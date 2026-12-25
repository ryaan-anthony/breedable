class Event < ApplicationRecord
  belongs_to :circle
  belongs_to :player, optional: true
end
