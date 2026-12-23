import { parseCsv, readBlob } from "@/test/csv";
import { downloadCsv, toCsv } from "../csv";

describe("toCsv", () => {
  it("keeps a comma, a quote and a line break inside their cell", () => {
    const note = 'Use a "two pointers" pass, then\nsort.\r\nDone';
    const text = toCsv([
      ["Name", "Note"],
      ["A, B and C", note],
    ]);

    expect(text).toBe(
      '"Name","Note"\r\n' +
        '"A, B and C","Use a ""two pointers"" pass, then\nsort.\r\nDone"\r\n',
    );
    expect(parseCsv(text)).toEqual([
      ["Name", "Note"],
      ["A, B and C", note],
    ]);
  });

  it("writes numbers as they are and empty values as empty cells", () => {
    expect(parseCsv(toCsv([[1900, null, undefined, "", 0]]))).toEqual([
      ["1900", "", "", "", "0"],
    ]);
  });

  it("defuses a cell a spreadsheet would run as a formula", () => {
    const risky = ["=1+1", "+1", "-1", "@SUM(A1)", "\tx", "\rx"];
    expect(parseCsv(toCsv([risky]))[0]).toEqual(risky.map((v) => `'${v}`));
    expect(parseCsv(toCsv([["a=b", "dp-1", 1]]))[0]).toEqual([
      "a=b",
      "dp-1",
      "1",
    ]);
  });
});

describe("downloadCsv", () => {
  it("saves the rows under the given name, marked as UTF-8 for Excel", async () => {
    let blob: Blob | undefined;
    URL.createObjectURL = jest.fn((b: Blob) => {
      blob = b;
      return "blob:csv";
    });
    URL.revokeObjectURL = jest.fn();
    const click = jest
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe("queue.csv");
        expect(this.href).toBe("blob:csv");
      });

    downloadCsv("queue.csv", [["Name"], ["Přehled"]]);

    expect(click).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:csv");
    expect(blob?.type).toBe("text/csv;charset=utf-8");
    const bytes = await readBlob(blob!);
    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(bytes.subarray(3).toString("utf8")).toBe('"Name"\r\n"Přehled"\r\n');
    click.mockRestore();
  });
});
