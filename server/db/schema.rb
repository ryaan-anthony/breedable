# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_28_020000) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "blocks", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "player_id", null: false
    t.uuid "blocked_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["blocked_id"], name: "index_blocks_on_blocked_id"
    t.index ["player_id", "blocked_id"], name: "index_blocks_on_player_id_and_blocked_id", unique: true
  end

  create_table "circles", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "name", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
  end

  create_table "creatures", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "owner_id"
    t.string "genus", null: false
    t.string "species", null: false
    t.jsonb "slots", null: false
    t.jsonb "mutated", default: [], null: false
    t.bigint "seed", null: false
    t.integer "version", null: false
    t.boolean "novel", default: false, null: false
    t.boolean "heirloom", default: false, null: false
    t.uuid "parent_a_id"
    t.uuid "parent_b_id"
    t.uuid "litter"
    t.integer "generation", default: 0, null: false
    t.integer "descendants", default: 0, null: false
    t.boolean "counted", default: false, null: false
    t.integer "breeds", default: 0, null: false
    t.datetime "ready_at"
    t.datetime "hatches_at", null: false
    t.datetime "gifted_at"
    t.datetime "released_at"
    t.string "place", default: "home", null: false
    t.integer "walk_order"
    t.uuid "circle_id"
    t.boolean "listed", default: false, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "opened", default: true, null: false
    t.boolean "dipped", default: false, null: false
    t.boolean "glows", default: false, null: false
    t.index ["circle_id"], name: "index_creatures_on_circle_id"
    t.index ["owner_id", "place"], name: "index_creatures_on_owner_id_and_place"
    t.index ["parent_a_id"], name: "index_creatures_on_parent_a_id"
    t.index ["parent_b_id"], name: "index_creatures_on_parent_b_id"
    t.check_constraint "(place::text = 'circle'::text) = (circle_id IS NOT NULL)", name: "creature_circle"
    t.check_constraint "NOT listed OR place::text = 'circle'::text", name: "creature_listed"
    t.check_constraint "place::text = ANY (ARRAY['home'::character varying, 'walk'::character varying, 'circle'::character varying, 'nest'::character varying, 'wild'::character varying]::text[])", name: "creature_place"
  end

  create_table "events", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "circle_id", null: false
    t.uuid "player_id"
    t.string "kind", null: false
    t.string "species"
    t.datetime "created_at", null: false
    t.index ["circle_id", "created_at"], name: "index_events_on_circle_id_and_created_at"
    t.index ["player_id"], name: "index_events_on_player_id"
  end

  create_table "friendships", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "low_id", null: false
    t.uuid "high_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["high_id"], name: "index_friendships_on_high_id"
    t.index ["low_id", "high_id"], name: "index_friendships_on_low_id_and_high_id", unique: true
    t.check_constraint "low_id < high_id", name: "friendships_order"
  end

  create_table "invites", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "circle_id", null: false
    t.uuid "from_id", null: false
    t.uuid "to_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["circle_id", "to_id"], name: "index_invites_on_circle_id_and_to_id", unique: true
    t.index ["from_id"], name: "index_invites_on_from_id"
    t.index ["to_id"], name: "index_invites_on_to_id"
  end

  create_table "meetings", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "low_id", null: false
    t.uuid "high_id", null: false
    t.datetime "created_at", null: false
    t.index ["high_id"], name: "index_meetings_on_high_id"
    t.index ["low_id", "high_id"], name: "index_meetings_on_low_id_and_high_id", unique: true
    t.check_constraint "low_id < high_id", name: "meetings_order"
  end

  create_table "memberships", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "circle_id", null: false
    t.uuid "player_id", null: false
    t.uuid "invited_by_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["circle_id", "player_id"], name: "index_memberships_on_circle_id_and_player_id", unique: true
    t.index ["invited_by_id"], name: "index_memberships_on_invited_by_id"
    t.index ["player_id"], name: "index_memberships_on_player_id"
  end

  create_table "pair_waits", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "low_id", null: false
    t.uuid "high_id", null: false
    t.integer "step", default: 0, null: false
    t.datetime "last_at", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["high_id"], name: "index_pair_waits_on_high_id"
    t.index ["low_id", "high_id"], name: "index_pair_waits_on_low_id_and_high_id", unique: true
    t.check_constraint "low_id < high_id", name: "pair_waits_order"
  end

  create_table "partings", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "player_id", null: false
    t.uuid "resident_id", null: false
    t.datetime "created_at", null: false
    t.index ["player_id", "resident_id"], name: "index_partings_on_player_id_and_resident_id", unique: true
    t.index ["resident_id"], name: "index_partings_on_resident_id"
  end

  create_table "picks", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "from_id", null: false
    t.uuid "to_id", null: false
    t.boolean "yes", null: false
    t.datetime "created_at", null: false
    t.index ["created_at"], name: "index_picks_on_created_at"
    t.index ["from_id", "to_id"], name: "index_picks_on_from_id_and_to_id", unique: true
    t.index ["to_id", "yes"], name: "index_picks_on_to_id_and_yes"
  end

  create_table "players", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "key_digest", null: false
    t.string "name", null: false
    t.boolean "first_friend_paid", default: false, null: false
    t.date "last_wild_on"
    t.datetime "seen_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.uuid "guide_id"
    t.integer "resident_number"
    t.datetime "asked_at"
    t.string "place", default: "meadow", null: false
    t.datetime "reached_at"
    t.datetime "reached_before"
    t.integer "played", default: 0, null: false
    t.integer "ask_after", default: 0, null: false
    t.datetime "beat_at"
    t.string "places", default: [], null: false, array: true
    t.datetime "dipped_at"
    t.index ["guide_id"], name: "index_players_on_guide_id"
    t.index ["key_digest"], name: "index_players_on_key_digest", unique: true
    t.index ["name"], name: "index_players_on_name", unique: true
    t.index ["resident_number"], name: "index_players_on_resident_number", unique: true
    t.index ["seen_at"], name: "index_players_on_seen_at"
  end

  create_table "requests", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "kind", null: false
    t.string "status", default: "open", null: false
    t.uuid "circle_id"
    t.uuid "from_id", null: false
    t.uuid "to_id", null: false
    t.uuid "offered_id", null: false
    t.uuid "wanted_id", null: false
    t.datetime "expires_at", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["circle_id"], name: "index_requests_on_circle_id"
    t.index ["from_id"], name: "index_requests_on_from_id"
    t.index ["offered_id"], name: "one_open_request_per_creature", unique: true, where: "((status)::text = 'open'::text)"
    t.index ["to_id"], name: "index_requests_on_to_id"
    t.index ["wanted_id"], name: "index_requests_on_wanted_id"
  end

  create_table "solid_cache_entries", force: :cascade do |t|
    t.binary "key", null: false
    t.binary "value", null: false
    t.datetime "created_at", null: false
    t.bigint "key_hash", null: false
    t.integer "byte_size", null: false
    t.index ["byte_size"], name: "index_solid_cache_entries_on_byte_size"
    t.index ["key_hash", "byte_size"], name: "index_solid_cache_entries_on_key_hash_and_byte_size"
    t.index ["key_hash"], name: "index_solid_cache_entries_on_key_hash", unique: true
  end

  create_table "solid_queue_batch_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.bigint "batch_id", null: false
    t.datetime "created_at", null: false
    t.index ["batch_id"], name: "index_solid_queue_batch_executions_on_batch_id"
    t.index ["job_id"], name: "index_solid_queue_batch_executions_on_job_id", unique: true
  end

  create_table "solid_queue_batches", force: :cascade do |t|
    t.string "active_job_batch_id"
    t.string "description"
    t.text "on_finish"
    t.text "on_success"
    t.text "on_failure"
    t.text "metadata"
    t.integer "total_jobs", default: 0, null: false
    t.integer "completed_jobs", default: 0, null: false
    t.integer "failed_jobs", default: 0, null: false
    t.datetime "enqueued_at"
    t.datetime "finished_at"
    t.datetime "failed_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["active_job_batch_id"], name: "index_solid_queue_batches_on_active_job_batch_id", unique: true
    t.index ["finished_at"], name: "index_solid_queue_batches_on_finished_at"
  end

  create_table "solid_queue_blocked_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.string "queue_name", null: false
    t.integer "priority", default: 0, null: false
    t.string "concurrency_key", null: false
    t.datetime "expires_at", null: false
    t.datetime "created_at", null: false
    t.index ["concurrency_key", "priority", "job_id"], name: "index_solid_queue_blocked_executions_for_release"
    t.index ["expires_at", "concurrency_key"], name: "index_solid_queue_blocked_executions_for_maintenance"
    t.index ["job_id"], name: "index_solid_queue_blocked_executions_on_job_id", unique: true
  end

  create_table "solid_queue_claimed_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.bigint "process_id"
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_claimed_executions_on_job_id", unique: true
    t.index ["process_id", "job_id"], name: "index_solid_queue_claimed_executions_on_process_id_and_job_id"
  end

  create_table "solid_queue_failed_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.text "error"
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_failed_executions_on_job_id", unique: true
  end

  create_table "solid_queue_jobs", force: :cascade do |t|
    t.string "queue_name", null: false
    t.string "class_name", null: false
    t.text "arguments"
    t.integer "priority", default: 0, null: false
    t.string "active_job_id"
    t.datetime "scheduled_at"
    t.datetime "finished_at"
    t.string "concurrency_key"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "batch_id"
    t.index ["active_job_id"], name: "index_solid_queue_jobs_on_active_job_id"
    t.index ["batch_id"], name: "index_solid_queue_jobs_on_batch_id"
    t.index ["class_name"], name: "index_solid_queue_jobs_on_class_name"
    t.index ["finished_at"], name: "index_solid_queue_jobs_on_finished_at"
    t.index ["queue_name", "finished_at"], name: "index_solid_queue_jobs_for_filtering"
    t.index ["scheduled_at", "finished_at"], name: "index_solid_queue_jobs_for_alerting"
  end

  create_table "solid_queue_pauses", force: :cascade do |t|
    t.string "queue_name", null: false
    t.datetime "created_at", null: false
    t.index ["queue_name"], name: "index_solid_queue_pauses_on_queue_name", unique: true
  end

  create_table "solid_queue_processes", force: :cascade do |t|
    t.string "kind", null: false
    t.datetime "last_heartbeat_at", null: false
    t.bigint "supervisor_id"
    t.integer "pid", null: false
    t.string "hostname"
    t.text "metadata"
    t.datetime "created_at", null: false
    t.string "name", null: false
    t.index ["last_heartbeat_at"], name: "index_solid_queue_processes_on_last_heartbeat_at"
    t.index ["name", "supervisor_id"], name: "index_solid_queue_processes_on_name_and_supervisor_id", unique: true
    t.index ["supervisor_id"], name: "index_solid_queue_processes_on_supervisor_id"
  end

  create_table "solid_queue_ready_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.string "queue_name", null: false
    t.integer "priority", default: 0, null: false
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_ready_executions_on_job_id", unique: true
    t.index ["priority", "job_id"], name: "index_solid_queue_poll_all"
    t.index ["queue_name", "priority", "job_id"], name: "index_solid_queue_poll_by_queue"
  end

  create_table "solid_queue_recurring_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.string "task_key", null: false
    t.datetime "run_at", null: false
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_recurring_executions_on_job_id", unique: true
    t.index ["task_key", "run_at"], name: "index_solid_queue_recurring_executions_on_task_key_and_run_at", unique: true
  end

  create_table "solid_queue_recurring_tasks", force: :cascade do |t|
    t.string "key", null: false
    t.string "schedule", null: false
    t.string "command", limit: 2048
    t.string "class_name"
    t.text "arguments"
    t.string "queue_name"
    t.integer "priority", default: 0
    t.boolean "static", default: true, null: false
    t.text "description"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["key"], name: "index_solid_queue_recurring_tasks_on_key", unique: true
    t.index ["static"], name: "index_solid_queue_recurring_tasks_on_static"
  end

  create_table "solid_queue_scheduled_executions", force: :cascade do |t|
    t.bigint "job_id", null: false
    t.string "queue_name", null: false
    t.integer "priority", default: 0, null: false
    t.datetime "scheduled_at", null: false
    t.datetime "created_at", null: false
    t.index ["job_id"], name: "index_solid_queue_scheduled_executions_on_job_id", unique: true
    t.index ["scheduled_at", "priority", "job_id"], name: "index_solid_queue_dispatch_all"
  end

  create_table "solid_queue_semaphores", force: :cascade do |t|
    t.string "key", null: false
    t.integer "value", default: 1, null: false
    t.datetime "expires_at", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["expires_at"], name: "index_solid_queue_semaphores_on_expires_at"
    t.index ["key", "value"], name: "index_solid_queue_semaphores_on_key_and_value"
    t.index ["key"], name: "index_solid_queue_semaphores_on_key", unique: true
  end

  create_table "visits", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "guest_id", null: false
    t.uuid "host_id", null: false
    t.datetime "leaves_at", null: false
    t.string "place", default: "meadow", null: false
    t.index ["guest_id"], name: "index_visits_on_guest_id", unique: true
    t.index ["host_id"], name: "index_visits_on_host_id"
    t.check_constraint "guest_id <> host_id", name: "visits_not_self"
  end

  create_table "waves", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "from_id", null: false
    t.uuid "to_id", null: false
    t.datetime "sent_at", null: false
    t.index ["from_id", "to_id"], name: "index_waves_on_from_id_and_to_id", unique: true
    t.index ["to_id"], name: "index_waves_on_to_id"
  end

  add_foreign_key "blocks", "players"
  add_foreign_key "blocks", "players", column: "blocked_id"
  add_foreign_key "creatures", "circles"
  add_foreign_key "creatures", "creatures", column: "parent_a_id"
  add_foreign_key "creatures", "creatures", column: "parent_b_id"
  add_foreign_key "creatures", "players", column: "owner_id"
  add_foreign_key "events", "circles"
  add_foreign_key "events", "players", on_delete: :nullify
  add_foreign_key "friendships", "players", column: "high_id"
  add_foreign_key "friendships", "players", column: "low_id"
  add_foreign_key "invites", "circles"
  add_foreign_key "invites", "players", column: "from_id"
  add_foreign_key "invites", "players", column: "to_id"
  add_foreign_key "memberships", "circles"
  add_foreign_key "memberships", "players"
  add_foreign_key "memberships", "players", column: "invited_by_id"
  add_foreign_key "pair_waits", "players", column: "high_id"
  add_foreign_key "pair_waits", "players", column: "low_id"
  add_foreign_key "partings", "players"
  add_foreign_key "partings", "players", column: "resident_id"
  add_foreign_key "players", "creatures", column: "guide_id"
  add_foreign_key "requests", "circles"
  add_foreign_key "requests", "creatures", column: "offered_id"
  add_foreign_key "requests", "creatures", column: "wanted_id"
  add_foreign_key "requests", "players", column: "from_id"
  add_foreign_key "requests", "players", column: "to_id"
  add_foreign_key "solid_queue_batch_executions", "solid_queue_batches", column: "batch_id", on_delete: :cascade
  add_foreign_key "solid_queue_batch_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_blocked_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_claimed_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_failed_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_ready_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_recurring_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "solid_queue_scheduled_executions", "solid_queue_jobs", column: "job_id", on_delete: :cascade
  add_foreign_key "visits", "players", column: "guest_id"
  add_foreign_key "visits", "players", column: "host_id"
  add_foreign_key "waves", "players", column: "from_id"
  add_foreign_key "waves", "players", column: "to_id"
end
