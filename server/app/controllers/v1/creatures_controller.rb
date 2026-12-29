module V1
  class CreaturesController < ApplicationController
    def update = one(play.move(id, params.require(:place).to_s, order: params[:order].is_a?(Integer) ? params[:order] : nil))
    def open = one(play.open(id))
    def dip = one(play.dip(id, id(:grove_id)))
    def give = play.give(id, id(:player_id)).then { head :no_content }
    def release = play.release(id).then { head :no_content }

    private

    def one(creature) = render(json: creature.as_mine)
  end
end
