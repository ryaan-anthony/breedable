# Someone ended a friendship with a resident (RES-018).
class Parting < ApplicationRecord
  DISTANCE = 30.days
  belongs_to :player
  belongs_to :resident, class_name: "Player"
  scope :recent, -> { where(created_at: DISTANCE.ago..) }
end
