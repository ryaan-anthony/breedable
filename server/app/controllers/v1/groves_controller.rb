module V1
  class GrovesController < ApplicationController
    def create = grove(play.open_grove(id(:friend_id)), :created)
    def show = grove(@me.circles.find_by(id:) || raise(Refused, :not_found))
    def destroy = play.leave_grove(id).then { head :no_content }
    def invite = play.invite(id, id(:player_id)).then { head :created }
    def accept = grove(play.accept_invite(id))
    def decline = play.decline_invite(id).then { head :no_content }

    private

    def grove(circle, status = :ok) = render(json: View.new(@me).grove(circle, after:), status:)
  end
end
