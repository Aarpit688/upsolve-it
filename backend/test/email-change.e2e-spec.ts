import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { MongooseModule, getModelToken } from '@nestjs/mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import bcrypt from 'bcryptjs';
import type { Model } from 'mongoose';
import { AuthService } from '../src/modules/auth/auth.service';
import {
  User,
  UserSchema,
  type UserDocument,
} from '../src/modules/auth/schemas/user.schema';
import {
  RefreshToken,
  RefreshTokenSchema,
} from '../src/modules/auth/schemas/refresh-token.schema';
import {
  PasswordResetChallenge,
  PasswordResetChallengeSchema,
} from '../src/modules/auth/schemas/password-reset-challenge.schema';
import { AuditLogsService } from '../src/modules/audit-logs/audit-logs.service';
import { TransactionsService } from '../src/common/database/transactions.module';

jest.setTimeout(120_000);

const PASSWORD = 'Right-pass-1!';

/** A confirmed account email is changed with the password and a code to the new address. */
describe('changing a confirmed account email', () => {
  let mongo: MongoMemoryServer;
  let auth: AuthService;
  let users: Model<UserDocument>;
  let challenges: Model<unknown>;
  let close: () => Promise<void>;
  let warn: jest.SpyInstance;

  /** The code is only ever mailed; without a mailbox it goes to the log. */
  const codeFor = (username: string) =>
    warn.mock.calls
      .map(([message]) => String(message))
      .reverse()
      .find((message) => message.startsWith(`Email code for ${username}:`))!
      .split(': ')[1];
  const account = (username: string) =>
    users.findOne({ username }).then((user) => user!);

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    const module = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(mongo.getUri()),
        MongooseModule.forFeature([
          { name: User.name, schema: UserSchema },
          { name: RefreshToken.name, schema: RefreshTokenSchema },
          {
            name: PasswordResetChallenge.name,
            schema: PasswordResetChallengeSchema,
          },
        ]),
      ],
      providers: [
        AuthService,
        {
          provide: JwtService,
          useValue: new JwtService({
            secret: 'test-access-secret-at-least-32-characters',
          }),
        },
        { provide: AuditLogsService, useValue: { logAction: jest.fn() } },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) =>
              key === 'JWT_REFRESH_SECRET'
                ? 'test-refresh-secret-at-least-32-characters'
                : undefined,
          },
        },
        {
          provide: TransactionsService,
          useValue: { run: (work: () => Promise<unknown>) => work() },
        },
      ],
    }).compile();
    close = () => module.close();
    auth = module.get(AuthService);
    users = module.get(getModelToken(User.name));
    challenges = module.get(getModelToken(PasswordResetChallenge.name));
    await users.init();
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();

    const password = await bcrypt.hash(PASSWORD, 4);
    await users.create([
      {
        username: 'ali',
        email: 'ali@example.com',
        emailVerified: true,
        password,
      },
      {
        username: 'sara',
        email: 'sara@example.com',
        emailVerified: true,
        password,
      },
      {
        username: 'omar',
        email: 'omar@example.com',
        emailVerified: true,
        password,
      },
      { username: 'nour', email: 'nour@example.com', password },
    ]);
  });

  afterAll(async () => {
    warn.mockRestore();
    await close();
    await mongo.stop();
  });

  it('refuses without the right password', async () => {
    await expect(
      auth.changeEmail(
        await account('ali'),
        'new@example.com',
        'Wrong-pass-1!',
      ),
    ).rejects.toThrow('That password is not right.');
    expect((await account('ali')).pendingEmail ?? null).toBeNull();
  });

  it('refuses even the right password once the tries are used up', async () => {
    await users.create({
      username: 'guessed',
      email: 'guessed@example.com',
      emailVerified: true,
      password: await bcrypt.hash(PASSWORD, 4),
    });
    for (let i = 0; i < 5; i++)
      await expect(
        auth.checkPassword(await account('guessed'), 'Wrong-pass-1!'),
      ).rejects.toThrow('That password is not right.');
    await expect(
      auth.checkPassword(await account('guessed'), PASSWORD),
    ).rejects.toThrow('Too many tries.');
  });

  it('refuses an account whose email is not confirmed yet', async () => {
    await expect(
      auth.changeEmail(await account('nour'), 'new@example.com', PASSWORD),
    ).rejects.toThrow('Confirm your current email first.');
  });

  it('refuses an address another account has confirmed', async () => {
    await expect(
      auth.changeEmail(await account('sara'), 'Ali@Example.com', PASSWORD),
    ).rejects.toThrow('That email already has an account.');
    expect((await account('sara')).pendingEmail ?? null).toBeNull();
  });

  it('keeps the old address working until the code is typed', async () => {
    const { user } = await auth.changeEmail(
      await account('ali'),
      ' New@Example.com ',
      PASSWORD,
    );
    expect(user).toMatchObject({
      email: 'ali@example.com',
      emailVerified: true,
      pendingEmail: 'new@example.com',
    });
    await expect(
      auth.login('ali@example.com', PASSWORD, '10.0.2.1'),
    ).resolves.toBeDefined();
    await expect(
      auth.login('new@example.com', PASSWORD, '10.0.2.2'),
    ).rejects.toThrow('Invalid credentials');
  });

  it('changes nothing for a wrong code', async () => {
    const ali = await account('ali');
    const wrong = codeFor('ali') === '000000' ? '000001' : '000000';
    await expect(auth.confirmEmail(String(ali._id), wrong)).rejects.toThrow(
      'That code is not right.',
    );
    expect((await account('ali')).email).toBe('ali@example.com');
  });

  it('swaps the address on the right code and ends open password resets', async () => {
    const ali = await account('ali');
    await challenges.collection.insertOne({ userId: ali._id });
    const { user } = await auth.confirmEmail(String(ali._id), codeFor('ali'));
    expect(user).toMatchObject({
      email: 'new@example.com',
      emailVerified: true,
      pendingEmail: null,
    });
    expect(await challenges.countDocuments({ userId: ali._id })).toBe(0);
    await expect(
      auth.login('new@example.com', PASSWORD, '10.0.2.3'),
    ).resolves.toBeDefined();
    await expect(
      auth.login('ali@example.com', PASSWORD, '10.0.2.4'),
    ).rejects.toThrow('Invalid credentials');
  });

  it('drops a cancelled change together with its code', async () => {
    const omar = await account('omar');
    await auth.changeEmail(omar, 'other@example.com', PASSWORD);
    const code = codeFor('omar');
    const { user } = await auth.cancelEmailChange(await account('omar'));
    expect(user).toMatchObject({
      email: 'omar@example.com',
      pendingEmail: null,
    });
    await expect(auth.confirmEmail(String(omar._id), code)).rejects.toThrow(
      'That code has expired.',
    );
    expect((await account('omar')).email).toBe('omar@example.com');
  });
});
