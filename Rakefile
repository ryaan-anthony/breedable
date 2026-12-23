# frozen_string_literal: true

desc "Validate name libraries and run tests (NAM-001–NAM-009, PRV-006)"
task :names do
  sh "ruby scripts/validate_names.rb"
  sh "ruby scripts/test_validate_names.rb"
end

task default: :names
