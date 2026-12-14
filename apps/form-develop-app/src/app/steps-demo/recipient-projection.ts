export function projectRecipient(
  recipient: { name: string; method: string; amount: number; comment: string },
  showComment: boolean,
) {
  return {
    name: recipient.name,
    method: recipient.method === 'pickup' ? 'Самовывоз' : 'Доставка',
    amount: recipient.amount,
    ...(showComment ? { comment: recipient.comment.trim() || 'Не указано' } : {}),
  }
}

export const recipientLabels = {
  name: 'Получатель',
  method: 'Способ получения',
  amount: 'Количество',
  comment: 'Комментарий',
}
