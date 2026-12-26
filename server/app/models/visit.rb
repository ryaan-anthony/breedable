class Visit < ApplicationRecord
  belongs_to :guest, class_name: "Player"
  belongs_to :host, class_name: "Player"
  scope :now, -> { where(leaves_at: Time.current..) }
end
