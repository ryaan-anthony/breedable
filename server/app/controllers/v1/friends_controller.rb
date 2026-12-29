module V1
  class FriendsController < ApplicationController
    rate_limit to: 30, within: 1.minute, only: :scan, name: "scan", by: -> { @me&.id }, with: -> { render_code(:slow_down, 429) }

    def code = render(json: { code: play.code(params[:circle_id] && id(:circle_id)), seconds: Play::CODE_LIFE.to_i })
    def scan = play.scan(params.require(:code)).then { |r| render json: { friend: View.new(@me).person(r[:friend]), eggs: r[:eggs].select { |e| e.owner_id == @me.id }.map(&:as_mine), circle: r[:circle]&.slice(:id, :name) }, status: :created }
    def index = render(json: View.new(@me).friends)
    def creatures = render(json: View.new(@me).friend(id, after:))
    def destroy = play.unfriend(id).then { head :no_content }
    def block = play.block(id).then { head :no_content }
    def unblock = play.unblock(id).then { head :no_content }
  end
end
