---
applyTo: '**'
---
Coding standards, domain knowledge, and preferences that AI should follow.

Password for user REDACTED: REDACTED

                                 Table "public.__production"
       Column       |            Type             | Collation | Nullable |      Default      
--------------------+-----------------------------+-----------+----------+-------------------
 id                 | integer                     |           |          | 
 reference          | character varying(255)      |           |          | 
 language_id        | integer                     |           |          | 
 title              | character varying(255)      |           |          | 
 title_ro           | character varying(255)      |           |          | 
 title_en           | character varying(255)      |           |          | 
 name_original      | character varying(255)      |           |          |
 name_ro            | character varying(255)      |           |          |
 category_id        | integer                     |           |          |
 genre_id           | integer                     |           |          |
 type_id            | integer                     |           |          |
 premiere_date      | character varying(255)      |           |          |
 premiere_year      | integer                     |           |          |
 premiere_month     | integer                     |           |          |
 show_date          | boolean                     |           |          |
 institution_id     | integer                     |           |          |
 work_id            | integer                     |           |          |
 parent_id          | integer                     |           |          |
 rank               | integer                     |           |          |
 acts               | character varying(255)      |           |          |
 hours              | integer                     |           |          |
 minutes            | integer                     |           |          |
 notes              | character varying           |           |          |
 notes_en           | character varying           |           |          |
 description        | character varying           |           |          |
 description_en     | character varying           |           |          |
 last_edit_date     | character varying           |           |          |
 last_edit_user_id  | integer                     |           |          |
 work_ids           | character varying           |           |          |
 end_date           | text                        |           |          |
 venue              | character varying(255)      |           |          |
 director           | character varying(255)      |           |          |
 image_url          | character varying(255)      |           |          |
 slug               | character varying(255)      |           |          |
 production_type    | character varying(100)      |           |          |
 genre              | character varying(255)      |           |          |
 works              | text                        |           |          |
 duration           | integer                     |           |          |
 synopsis           | text                        |           |          |
 program_notes      | text                        |           |          |
 production_cast    | text                        |           |          |
 cast               | text                        |           |          |
 country            | character varying(100)      |           |          |
 season             | character varying(100)      |           |          |
 status             | character varying(50)       |           |          |
 image              | text                        |           |          |
 poster_url         | text                        |           |          |
 wikipedia_url      | text                        |           |          |
 imdb_url           | text                        |           |          |
 trailer_url        | text                        |           |          |
 official_site      | text                        |           |          | 
 website_url        | text                        |           |          |
 awards             | text                        |           |          |
 budget             | numeric                     |           |          |
 box_office         | numeric                     |           |          |
 description_ro     | text                        |           |          |
 notes_ro           | text                        |           |          |
 synopsis_ro        | text                        |           |          |
 synopsis_en        | text                        |           |          |
 program_notes_ro   | text                        |           |          |
 program_notes_en   | text                        |           |          |
 original_title     | text                        |           |          |
 historical_context | text                        |           |          |
 critical_analysis  | text                        |           |          |
 type               | text                        |           |          |
 language           | text                        |           |          |
 age_restriction    | text                        |           |          |
 assistant_director | text                        |           |          |
 scenographer       | text                        |           |          |
 costume_designer   | text                        |           |          |
 music_composer     | text                        |           |          |
 choreographer      | text                        |           |          |
 sound_designer     | text                        |           |          |
 lighting_designer  | text                        |           |          |
 video_designer     | text                        |           |          |
 dramaturg          | text                        |           |          |
 producer           | text                        |           |          |
 executive_producer | text                        |           |          |
 closing_date       | date                        |           |          |
 year               | integer                     |           |          |
 premiere_venue     | text                        |           |          |
 premiere_hall      | text                        |           |          |
 city               | text                        |           |          |
 performances_count | integer                     |           |          |
 total_performances | integer                     |           |          |
 website            | text                        |           |          |
 facebook           | text                        |           |          |
 instagram          | text                        |           |          |
 instagram_url      | text                        |           |          |
 youtube            | text                        |           |          |
 youtube_url        | text                        |           |          |
 bibliography       | text                        |           |          |
 internal_notes     | text                        |           |          |
 created_at         | timestamp without time zone |           |          | CURRENT_TIMESTAMP
 updated_at         | timestamp without time zone |           |          | CURRENT_TIMESTAMP


                                    Table "public.__person"
        Column         |            Type             | Collation | Nullable |      Default
-----------------------+-----------------------------+-----------+----------+-------------------
 id                    | integer                     |           |          |
 last_name             | character varying(255)      |           |          |
 first_name            | character varying(255)      |           |          |
 dates                 | character varying(255)      |           |          |
 qualifier             | character varying(255)      |           |          |
 country_id            | integer                     |           |          |
 biography             | character varying           |           |          |
 biography_en          | character varying           |           |          |
 actor                 | boolean                     |           |          |
 code                  | character varying(255)      |           |          |
 last_edit_user_id     | integer                     |           |          |
 last_edit_date        | character varying           |           |          |
 notes                 | text                        |           |          |
 notes_en              | text                        |           |          |
 birth_date            | date                        |           |          |
 death_date            | date                        |           |          |
 nationality           | character varying(100)      |           |          |
 sex                   | character varying(20)       |           |          |
 other_names           | character varying(255)      |           |          |
 birth_place           | character varying(255)      |           |          |
 death_place           | character varying(255)      |           |          |
 birth_year            | integer                     |           |          |
 death_year            | integer                     |           |          |
 countries_of_activity | text                        |           |          |
 profession            | character varying(255)      |           |          |
 qualification         | character varying(255)      |           |          |
 description           | text                        |           |          |
 description_en        | text                        |           |          |
 awards                | text                        |           |          |
 education             | text                        |           |          |
 career_highlights     | text                        |           |          |
 achievements          | text                        |           |          |
 bibliography          | text                        |           |          |
 image_url             | text                        |           |          |
 wikipedia_url         | text                        |           |          |
 imdb_url              | text                        |           |          |
 cinemagia_url         | text                        |           |          |
 digital_library_url   | text                        |           |          |
 institution_id        | integer                     |           |          |
 description_ro        | text                        |           |          |
 biography_ro          | text                        |           |          |
 notes_ro              | text                        |           |          |
 name_ro               | text                        |           |          |
 name_en               | text                        |           |          |
 full_name             | text                        |           |          |
 birth_name            | text                        |           |          |
 stage_name            | text                        |           |          |
 short_biography       | text                        |           |          |
 artistic_style        | text                        |           |          | 
 gender                | text                        |           |          |
 role                  | text                        |           |          |
 cast_role             | text                        |           |          |
 specialization        | text                        |           |          |
 influences            | text                        |           |          |
 website               | text                        |           |          |
 facebook              | text                        |           |          |
 instagram             | text                        |           |          |
 twitter               | text                        |           |          |
 internal_notes        | text                        |           |          |
 created_at            | timestamp without time zone |           |          | CURRENT_TIMESTAMP
 updated_at            | timestamp without time zone |           |          | CURRENT_TIMESTAMP
 name                  | text                        |           |          |
 slug                  | text                        |           |          |
 status                | text                        |           |          |


                                  Table "public.__institution"
       Column        |             Type              | Collation | Nullable |      Default
---------------------+-------------------------------+-----------+----------+-------------------
 id                  | integer                       |           |          |
 code                | character varying(255)        |           |          |
 name                | character varying(255)        |           |          |
 name_en             | character varying(255)        |           |          |
 type_id             | bigint                        |           |          |
 county              | character varying(255)        |           |          |
 city                | character varying(255)        |           |          |
 postal_code         | character varying(255)        |           |          |
 address             | character varying(255)        |           |          |
 telephone           | character varying(255)        |           |          |
 fax                 | character varying(255)        |           |          |
 email               | character varying(255)        |           |          |
 website             | character varying(255)        |           |          |
 narrative           | character varying             |           |          |
 narrative_en        | character varying             |           |          |
 location            | postgis.geography(Point,4326) |           |          |
 last_edit_date      | character varying             |           |          |
 last_edit_user_id   | bigint                        |           |          |
 description         | text                          |           |          |
 history             | text                          |           |          |
 notable_productions | text                          |           |          |
 activities          | text                          |           |          |
 achievements        | text                          |           |          |
 awards              | text                          |           |          |
 facebook_url        | character varying(255)        |           |          |
 founded_year        | integer                       |           |          |
 mission             | text                          |           |          |
 vision              | text                          |           |          |
 short_name          | character varying(255)        |           |          |
 type                | character varying(100)        |           |          |
 country             | character varying(100)        |           |          |
 phone               | character varying(50)         |           |          |
 facebook            | text                          |           |          |
 instagram_url       | text                          |           |          |
 youtube_url         | text                          |           |          |
 social_media        | text                          |           |          |
 description_en      | text                          |           |          |
 special_programs    | text                          |           |          |
 founding_year       | integer                       |           |          |
 founding_date       | character varying(50)         |           |          |
 capacity            | integer                       |           |          |
 director            | character varying(255)        |           |          |
 is_public           | boolean                       |           |          | true
 image_url           | text                          |           |          |
 image               | text                          |           |          |
 wikipedia_url       | text                          |           |          |
 digital_library_url | text                          |           |          |
 description_ro      | text                          |           |          |
 notes_ro            | text                          |           |          | 
 notes_en            | text                          |           |          |
 name_ro             | text                          |           |          |
 full_name           | text                          |           |          |
 acronym             | text                          |           |          |
 institution_type    | text                          |           |          |
 category            | text                          |           |          |
 closure_year        | integer                       |           |          |
 region              | text                          |           |          |
 instagram           | text                          |           |          |
 twitter             | text                          |           |          |
 youtube             | text                          |           |          |
 number_of_seats     | integer                       |           |          |
 facilities          | text                          |           |          |
 accreditation       | text                          |           |          |
 logo_url            | text                          |           |          |
 internal_notes      | text                          |           |          |
 created_at          | timestamp without time zone   |           |          | CURRENT_TIMESTAMP
 updated_at          | timestamp without time zone   |           |          | CURRENT_TIMESTAMP
 slug                | text                          |           |          |
 status              | text                          |           |          |
