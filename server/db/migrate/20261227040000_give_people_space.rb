# How often residents, all together, have asked someone for something lately (RES-018).
class GivePeopleSpace < ActiveRecord::Migration[8.1]
  def change
    add_column :players, :reached_at, :datetime
    add_column :players, :reached, :integer, null: false, default: 0
  end
end
