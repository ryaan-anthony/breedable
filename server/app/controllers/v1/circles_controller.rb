module V1
  class CirclesController < ApplicationController
    def names = render(json: { names: play.circle_names })
    def create = show_circle(play.start_circle(params.require(:ticket), id(:creature_id)), :created)
    def show
      circle = mine
      show_circle(circle) if stale?(etag: [ circle.id, circle.updated_at.to_f, circle.creatures.where(hatches_at: ..Time.current).maximum(:hatches_at).to_f, @me.hidden_ids.sort, @me.friend_ids.sort, Time.current.to_i / 300, after ], public: false)
    end
    def table = render(json: View.new(@me).table(mine, after:))
    def member = render(json: View.new(@me).member(mine, id(:player_id), after:))
    def invite = play.invite(id, id(:player_id)).then { head :created }
    def accept = show_circle(play.accept_invite(id, id(:creature_id)))
    def decline = play.decline_invite(id).then { head :no_content }

    private

    def mine = @me.circles.find_by(id:) || raise(Refused, :not_found)
    def show_circle(circle, status = :ok) = render(json: View.new(@me).circle(circle, after:), status:)
  end
end
