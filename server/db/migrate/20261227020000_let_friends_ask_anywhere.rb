# Friends trade and breed without a circle (BRD-006, TRD-003).
class LetFriendsAskAnywhere < ActiveRecord::Migration[8.1]
  def change = change_column_null(:requests, :circle_id, true)
end
