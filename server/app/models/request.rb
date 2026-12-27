class Request < ApplicationRecord
  belongs_to :circle, optional: true   # none between friends (TRD-003)
  belongs_to :from, class_name: "Player"
  belongs_to :to, class_name: "Player"
  belongs_to :offered, class_name: "Creature"
  belongs_to :wanted, class_name: "Creature"
  scope :live, -> { where(status: "open", expires_at: Time.current..) }
  scope :touching, ->(ids) { where(offered_id: ids).or(where(wanted_id: ids)) }
end
