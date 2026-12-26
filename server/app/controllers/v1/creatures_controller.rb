module V1
  class CreaturesController < ApplicationController
    def update = one(play.move(id, params.require(:place).to_s, circle_id: params[:circle_id] && id(:circle_id), leave:, order: params[:order].is_a?(Integer) ? params[:order] : nil))
    def breed = render(json: { creatures: play.breed_own(id, id(:partner_id)).map(&:as_mine) }, status: :created)
    def open = one(play.open(id))
    def take = one(play.take_wild(id))
    def list = one(play.list(id, true))
    def unlist = one(play.list(id, false))
    def give = play.give(id, id(:player_id), leave:).then { head :no_content }
    def release = play.release(id, leave:).then { head :no_content }

    private

    def one(creature) = render(json: creature.as_mine)
  end
end
