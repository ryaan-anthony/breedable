class Block < ApplicationRecord
  belongs_to :player
  belongs_to :blocked, class_name: "Player"
end
