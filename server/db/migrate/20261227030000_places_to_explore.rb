# Which place someone is in: the meadow, or one of the places to explore (ENC-039).
class PlacesToExplore < ActiveRecord::Migration[8.1]
  def change
    add_column :players, :place, :string, null: false, default: "meadow"
    add_column :visits, :place, :string, null: false, default: "meadow"
  end
end
