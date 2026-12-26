class Opened < ActiveRecord::Migration[8.1]
  # Whether its player has watched it hatch. Hatching waits for them, however long they're away.
  def change = add_column(:creatures, :opened, :boolean, null: false, default: true)
end
