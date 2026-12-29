module V1
  # Matching: one creature's cards, and its answer to one (BRD-014, BRD-015).
  class CardsController < ApplicationController
    def index = render(json: Deck.new(@me).cards(id))
    def create = render(json: { egg: play.pick(id, id(:card_id), params[:yes] == true)&.as_mine }, status: :created)
  end
end
