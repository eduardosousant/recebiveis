export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDate(dateString?: string | null): string {
  if (!dateString) return '-';
  // Handles YYYY-MM-DD or ISO strings without timezone shift
  const parts = dateString.split('T')[0].split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  const date = new Date(dateString);
  return isNaN(date.getTime()) ? '-' : date.toLocaleDateString('pt-BR');
}

export function formatMonthYear(referenceMonth: string): string {
  // e.g. "2026-09" -> "Setembro / 2026"
  if (!referenceMonth) return '-';
  const [year, month] = referenceMonth.split('-');
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  const monthIdx = parseInt(month, 10) - 1;
  const name = monthNames[monthIdx] || month;
  return `${name} de ${year}`;
}

export function formatDocument(doc: string): string {
  const clean = doc.replace(/\D/g, '');
  if (clean.length === 11) {
    // CPF: 000.000.000-00
    return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  } else if (clean.length === 14) {
    // CNPJ: 00.000.000/0000-00
    return clean.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  }
  return doc;
}

export function formatPhone(phone: string): string {
  const clean = phone.replace(/\D/g, '');
  if (clean.length === 11) {
    return clean.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  } else if (clean.length === 10) {
    return clean.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  }
  return phone;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

/**
 * Checks how many days left until a given closing day of the current month
 */
export function getDaysUntilClosing(closingDay: number): {
  daysRemaining: number;
  isToday: boolean;
  isPast: boolean;
  targetDate: string;
} {
  const today = new Date();
  const currentDay = today.getDate();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  let target = new Date(currentYear, currentMonth, closingDay);
  if (target < today && currentDay > closingDay) {
    // Target is next month
    target = new Date(currentYear, currentMonth + 1, closingDay);
  }

  const diffTime = target.getTime() - today.getTime();
  const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return {
    daysRemaining: days,
    isToday: currentDay === closingDay,
    isPast: currentDay > closingDay,
    targetDate: target.toISOString().split('T')[0],
  };
}

export function isInvoiceOverdue(dueDate: string, isPaid: boolean): boolean {
  if (isPaid || !dueDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate + 'T00:00:00');
  return due < today;
}

export function isInvoiceDueToday(dueDate: string, isPaid: boolean): boolean {
  if (isPaid || !dueDate) return false;
  const today = new Date();
  const due = new Date(dueDate + 'T00:00:00');
  return (
    today.getFullYear() === due.getFullYear() &&
    today.getMonth() === due.getMonth() &&
    today.getDate() === due.getDate()
  );
}
