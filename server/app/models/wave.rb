class Wave < ApplicationRecord
  LIFE = 3.hours      # how long it can be answered (ENC-001, ENC-003)
  AGAIN = 12.hours    # nobody can keep waving at someone who doesn't answer
  belongs_to :from, class_name: "Player"
  belongs_to :to, class_name: "Player"
  scope :between, ->(a, b) { where(from_id: [ a, b ], to_id: [ a, b ]) }
  scope :live, -> { where(sent_at: LIFE.ago..) }
end
