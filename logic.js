function nextReminderDate(dateString, recurrence, intervalDays, anchorDay) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(`${dateString}T00:00:00.000Z`);
  if (!Number.isInteger(year) || year < 1 || year > 9999 ||
      date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error("Data inválida.");
  }

  if (recurrence === "Mensal" || recurrence === "Trimestral") {
    const months = recurrence === "Mensal" ? 1 : 3;
    const desiredDay = anchorDay || day;
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + months);
    const endOfMonth = new Date(date);
    endOfMonth.setUTCMonth(endOfMonth.getUTCMonth() + 1, 0);
    const lastDay = endOfMonth.getUTCDate();
    date.setUTCDate(Math.min(desiredDay, lastDay));
  } else {
    const days = recurrence === "Semanal" ? 7 : intervalDays;
    if ((recurrence !== "Semanal" && recurrence !== "Personalizada") ||
        !Number.isInteger(days) || days < 1 || days > 3650) {
      throw new Error("Recorrência inválida.");
    }
    date.setUTCDate(date.getUTCDate() + days);
  }

  if (date.getUTCFullYear() > 9999) throw new Error("A próxima data ultrapassa o limite suportado.");
  return date.toISOString().slice(0, 10);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { nextReminderDate };
}
