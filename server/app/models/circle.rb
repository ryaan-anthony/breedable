class Circle < ApplicationRecord
  has_many :memberships
  has_many :players, through: :memberships
  has_many :creatures
end
