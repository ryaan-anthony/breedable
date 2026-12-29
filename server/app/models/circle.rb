# A hidden grove, shared by real friends (CIR-040). "Circle" is its first name, and still is inside the server.
class Circle < ApplicationRecord
  has_many :memberships
  has_many :players, through: :memberships
end
