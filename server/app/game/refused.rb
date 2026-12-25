# A move the rules don't allow. The code tells the app what to say.
class Refused < StandardError
  attr_reader :code
  def initialize(code) = super(@code = code.to_s)
end
