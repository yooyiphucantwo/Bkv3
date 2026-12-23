export class GameClock {
  constructor(config) {
    this.rate = Number(config.gameSecondsPerRealSecond) || 2.5;
    this.skipMinutes = Number(config.skipMinutes) || 10;
    this.current = new Date(
      config.startYear,
      config.startMonth - 1,
      config.startDay,
      config.startHour,
      config.startMinute,
      0,
      0
    ).getTime();
  }

  advanceReal(realSeconds) {
    if (!Number.isFinite(realSeconds) || realSeconds <= 0) return;
    this.current += realSeconds * this.rate * 1000;
  }

  skip() {
    this.current += this.skipMinutes * 60 * 1000;
  }

  getDate() {
    return new Date(this.current);
  }

  format() {
    const date = this.getDate();
    const pad = (value) => String(value).padStart(2, '0');
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} · ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
}
