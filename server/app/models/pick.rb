# One creature's answer to another's card. A yes stays until a match or until either changes hands. A no is never shown, and the card may come round again after a day (BRD-015).
class Pick < ApplicationRecord
  AGAIN = 1.day
  belongs_to :from, class_name: "Creature"
  belongs_to :to, class_name: "Creature"
  scope :touching, ->(ids) { where(from_id: ids).or(where(to_id: ids)) }
end
