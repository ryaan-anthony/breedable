# The real server with a clock the trial can move, for trying weeks of play in minutes. Never part of what is deployed.
# Run from server/: bundle exec puma -b tcp://127.0.0.1:3998 -t 8:8 ../residents/trial/config.ru
ENV["RAILS_ENV"] = "test"
require_relative "../../server/config/environment"
require "active_support/testing/time_helpers"
Rails.application.eager_load!
Rails.logger.level = :error
ActiveRecord::Base.logger = nil

class TrialClock
  include ActiveSupport::Testing::TimeHelpers
  def after_teardown = nil
  def initialize(app) = @app = app

  # /trial?now=<ms> moves the clock, &key= changes the residents' key, &down=1 makes the server unreachable.
  def call(env)
    if env["PATH_INFO"] == "/trial"
      q = Rack::Utils.parse_query(env["QUERY_STRING"])
      travel_to(Time.at(q["now"].to_i / 1000.0)) if q["now"]
      ENV["RESIDENTS_KEY"] = q["key"] if q["key"]
      @down = q["down"] == "1" if q["down"]
      return [ 200, {}, [ "ok" ] ]
    end
    return [ 503, { "content-type" => "application/json" }, [ '{"error":"down"}' ] ] if @down
    @app.call(env)
  end
end
