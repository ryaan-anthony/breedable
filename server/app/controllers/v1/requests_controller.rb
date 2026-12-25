module V1
  class RequestsController < ApplicationController
    def create = render(json: View.new(@me).ask(play.ask(params.require(:kind).to_s, id(:offered_id), id(:wanted_id))), status: :created)
    def accept = render(json: { creatures: play.accept(id).map { |c| c.reload.as_mine } })
    def decline = play.decline(id).then { head :no_content }
    def destroy = play.revoke(id).then { head :no_content }
  end
end
