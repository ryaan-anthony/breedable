module V1
  class FriendsController < ApplicationController
    rate_limit to: 30, within: 1.minute, only: :scan, name: "scan", by: -> { @me&.id }, with: -> { render_code(:slow_down, 429) }

    def code = render(json: { code: play.code, seconds: Play::CODE_LIFE.to_i })
    def scan = play.scan(params.require(:code)).then { |r| render json: { friend: View.new(@me).person(r[:friend]), eggs: r[:eggs].select { |e| e.owner_id == @me.id }.map(&:as_mine) }, status: :created }
    def destroy = play.unfriend(id).then { head :no_content }
    def block = play.block(id).then { head :no_content }
    def unblock = play.unblock(id).then { head :no_content }
  end
end
