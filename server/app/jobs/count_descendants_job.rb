# Adds new offspring to every ancestor's count, in the background (COL-008, TEC-018).
class CountDescendantsJob < ApplicationJob
  def perform(parent_a, parent_b, born)
    ActiveRecord::Base.connection.exec_update(<<~SQL, "Count descendants", [ parent_a, parent_b, born ])
      with recursive up(id) as (
        select id from creatures where id in ($1, $2)
        union
        select p.id from up join creatures c on c.id = up.id join creatures p on p.id in (c.parent_a_id, c.parent_b_id)
      )
      update creatures set descendants = descendants + $3 where id in (select id from up)
    SQL
  end
end
