import {
  calculateDueDate,
  isOverdue,
  daysOverdue,
  scheduleReminder,
  DAY_MS,
} from "../../src/logic/loanDue";

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("loanDue: calculateDueDate", () => {
  it("Returns a due date 14 day after the borrow date", () => {
    const dueTime = calculateDueDate(new Date("2026-11-01T10:00:00Z"));
    expect(dueTime.toISOString()).toBe("2026-11-15T10:00:00.000Z");
  });
});

describe("loanDue: isOverdue", () => {
  const overdueTime = new Date("2026-11-15T10:00:00Z");

  it("Returns false when the return is 1ms before overdue time", () => {
    jest.setSystemTime(overdueTime.getTime() - 1); //Set the time 1ms before the overdue, possible cause of: useFakeTimers

    const isOverdued = isOverdue(overdueTime);
    expect(isOverdued).toBe(false);
  });

  it("Returns false when the return is exactly on overdue time", () => {
    jest.setSystemTime(overdueTime.getTime()); //Set the time to be exact the overdue time, possible cause of: useFakeTimers

    const isOverdued = isOverdue(overdueTime);
    expect(isOverdued).toBe(false);
  });

  it("Returns true when the return is 1ms after overdue time", () => {
    jest.setSystemTime(overdueTime.getTime() + 1); //Set the time 1ms after the overdue, possible cause of: useFakeTimers

    const isOverdued = isOverdue(overdueTime);
    expect(isOverdued).toBe(true);
  });
});

describe("loanDue: daysOverdue", () => {
  const overdueTime = new Date("2026-11-15T10:00:00Z");
  const DAY_MS = 24 * 60 * 60 * 1000;

  it("Returns 0 when the due was fullfilled on overdue day", () => {
    jest.setSystemTime(overdueTime.getTime());

    expect(daysOverdue(overdueTime)).toBe(0);
  });

  it("Returns 1 when the due was 1ms after overdue day", () => {
    jest.setSystemTime(overdueTime.getTime() + 1);

    expect(daysOverdue(overdueTime)).toBe(1);
  });

  it("Returns 1 when the due was 1 day after overdue day", () => {
    jest.setSystemTime(overdueTime.getTime() + DAY_MS);

    expect(daysOverdue(overdueTime)).toBe(1);
  });

  it("Returns 2 when the due was 1 day and 1ms after overdue day", () => {
    jest.setSystemTime(overdueTime.getTime() + DAY_MS + 1);

    expect(daysOverdue(overdueTime)).toBe(2);
  });
});

describe("scheduleReminder", () => {
  const due = new Date("2026-11-15T10:00:00Z");
  const DAY_MS = 24 * 60 * 60 * 1000;
  // Die Erinnerung soll 1 Tag vorher feuern, also am 2026-11-14T10:00:00Z

  it("does not fire the reminder immediately", () => {
    jest.setSystemTime(new Date("2026-11-10T10:00:00Z"));
    const remind = jest.fn();

    scheduleReminder(due, remind);

    expect(remind).not.toHaveBeenCalled();
  });

  it("fires the reminder exactly one day before the due date", () => {
    jest.setSystemTime(new Date("2026-11-10T10:00:00Z"));
    const remind = jest.fn();
    const FOUR_DAYS = 4 * DAY_MS; // vom 10.11. bis zur Erinnerung am 14.11.

    scheduleReminder(due, remind);

    jest.advanceTimersByTime(FOUR_DAYS - 1); // 1 ms zu früh
    expect(remind).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1); // genau der Zeitpunkt
    expect(remind).toHaveBeenCalledTimes(1);
  });

  it.each([
    { now: "2026-11-14T10:00:00Z", label: "exactly one day is left" },
    { now: "2026-11-14T12:00:00Z", label: "less than one day is left" },
  ])("returns null and never fires when $label", ({ now }) => {
    jest.setSystemTime(new Date(now));
    const remind = jest.fn();

    const result = scheduleReminder(due, remind);

    expect(result).toBeNull();
    jest.runAllTimers(); // alle ausstehenden Timer sofort ausführen
    expect(remind).not.toHaveBeenCalled();
  });
});
