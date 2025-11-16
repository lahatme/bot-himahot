export const parseTimeRange = (timeString: string): { start: string; end: string } | null => {
  const match = timeString.match(/(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})/);
  if (!match) return null;

  return {
    start: `${match[1].padStart(2, '0')}:${match[2]}`,
    end: `${match[3].padStart(2, '0')}:${match[4]}`,
  };
};

export const parseTime = (timeString: string): string | null => {
  const match = timeString.match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;

  return `${match[1].padStart(2, '0')}:${match[2]}`;
};

export const calculateDuration = (start: string, end: string): number => {
  const [startHours, startMinutes] = start.split(':').map(Number);
  const [endHours, endMinutes] = end.split(':').map(Number);

  const startTotal = startHours * 60 + startMinutes;
  const endTotal = endHours * 60 + endMinutes;

  return endTotal - startTotal;
};

export const formatDuration = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) {
    return `${mins} דקות`;
  } else if (mins === 0) {
    return `${hours} שעות`;
  } else {
    return `${hours} שעות ו-${mins} דקות`;
  }
};

export const formatDate = (date: Date): string => {
  return new Intl.DateTimeFormat('he-IL', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
};

