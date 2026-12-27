class Parting < ApplicationRecord
  belongs_to :player
  belongs_to :resident, class_name: "Player"
end
