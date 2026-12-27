# When residents, any of them, last asked someone for something, and the time before that (RES-018).
class GivePeopleSpace < ActiveRecord::Migration[8.1]
  def change
    add_column :players, :reached_at, :datetime
    add_column :players, :reached_before, :datetime
  end
end
