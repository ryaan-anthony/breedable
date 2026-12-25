module V1
  class CirclesController < ApplicationController
    def names = render(json: { names: play.circle_names })
    def create = show_circle(play.start_circle(params.require(:ticket), id(:creature_id)), :created)
    def show
      circle = @me.circles.find_by(id:) or raise(Refused, :not_found)
      show_circle(circle) if stale?(etag: [ circle.id, circle.updated_at.to_f, circle.creatures.maximum(:updated_at).to_f, @me.hidden_ids.sort, params[:after] ], public: false)
    end
    def invite = play.invite(id, id(:player_id)).then { head :created }
    def accept = show_circle(play.accept_invite(id, id(:creature_id)))
    def decline = play.decline_invite(id).then { head :no_content }

    private

    def show_circle(circle, status = :ok) = render(json: View.new(@me).circle(circle, after: params[:after]), status:)
  end
end
