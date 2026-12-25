class Invite < ApplicationRecord
  belongs_to :circle
  belongs_to :from, class_name: "Player"
  belongs_to :to, class_name: "Player"
end
