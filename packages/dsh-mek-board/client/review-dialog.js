// Unarchived review cards open the acceptance dialog instead of the side inspector.
export function opensReviewDialog(card) {
  return card?.column === 'review' && !card.archivedAt
}
