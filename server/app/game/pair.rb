# Two players, always stored in the same order.
module Pair
  def self.of(a, b) = [ a, b ].minmax.then { |low, high| { low_id: low, high_id: high } }
end
