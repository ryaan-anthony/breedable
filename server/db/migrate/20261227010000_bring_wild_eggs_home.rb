# The game no longer hands out eggs by the day (ONB-009). Any that were waiting outside go to their player's home.
class BringWildEggsHome < ActiveRecord::Migration[8.1]
  def up = execute("update creatures set place = 'home', hatches_at = now() at time zone 'utc' where place = 'wild'")
  def down = nil
end
