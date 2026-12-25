class Membership < ApplicationRecord
  belongs_to :circle
  belongs_to :player
end
