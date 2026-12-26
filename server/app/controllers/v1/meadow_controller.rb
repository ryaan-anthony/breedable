module V1
  class MeadowController < ApplicationController
    def show = render(json: View.new(@me).meadow)
    def wave = render(json: play.wave(id), status: :created)
  end
end
