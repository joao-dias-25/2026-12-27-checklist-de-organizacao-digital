const test = require("node:test");
const assert = require("node:assert/strict");
const { nextReminderDate } = require("../logic.js");

test("avança lembretes semanais e personalizados pela data anterior", () => {
  assert.equal(nextReminderDate("2026-12-30", "Semanal"), "2027-01-06");
  assert.equal(nextReminderDate("2026-12-30", "Personalizada", 10), "2027-01-09");
});

test("preserva o dia original ao atravessar meses mais curtos", () => {
  const february = nextReminderDate("2028-01-31", "Mensal", 0, 31);
  assert.equal(february, "2028-02-29");
  assert.equal(nextReminderDate(february, "Mensal", 0, 31), "2028-03-31");
  assert.equal(nextReminderDate("2027-01-31", "Trimestral", 0, 31), "2027-04-30");
});

test("rejeita datas e intervalos inválidos", () => {
  assert.throws(() => nextReminderDate("2026-02-30", "Mensal"));
  assert.throws(() => nextReminderDate("2026-01-01", "Personalizada", 0));
  assert.throws(() => nextReminderDate("2026-01-01", "Personalizada", 1.5));
  assert.throws(() => nextReminderDate("2026-01-01", "Personalizada", 3651));
  assert.throws(() => nextReminderDate("2026-01-01", "Desconhecida", 7));
  assert.throws(() => nextReminderDate("9999-12-31", "Semanal"));
});
