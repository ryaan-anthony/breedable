# Rails writes each visitor's address in its log. A children's game shouldn't keep those (PRV-003).
Rails::Rack::Logger.prepend(Module.new do
  private

  def started_request_message(request) = "Started #{request.raw_request_method} \"#{request.path}\""
end)
