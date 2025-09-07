exports.id=242,exports.ids=[242],exports.modules={16050:(a,b,c)=>{"use strict";c.d(b,{Y:()=>f});var d=c(95100);let e="undefined"!=typeof process?process.env.FAL_KEY:void 0;e&&d.fal.config({credentials:e});let f=async(a,b,c)=>{if(!e)throw Error("FAL_KEY environment variable is not set.");try{if(!b)throw Error("User photo is required for thumbnail generation");console.log("Generating thumbnail with FAL AI nano-banana/edit model"),console.log("User photo length:",b.length);let c=(a=>{let b={piano:{posture:"sitting at a piano bench",position:"hands positioned over piano keys",atmosphere:"elegant and classical setting"},"electric-piano":{posture:"sitting at an electric piano",position:"hands on the keyboard",atmosphere:"modern studio or stage setting"},harpsichord:{posture:"sitting at a harpsichord",position:"hands on the keyboard",atmosphere:"classical or baroque setting"},"pipe-organ":{posture:"sitting at an organ console",position:"hands on multiple keyboards, feet on pedals",atmosphere:"church or concert hall setting"},celesta:{posture:"sitting at a celesta",position:"hands on the keyboard",atmosphere:"orchestral or chamber music setting"},"drum-kit":{posture:"sitting on a drum stool",position:"hands holding drumsticks, feet on pedals",atmosphere:"dynamic stage or studio setting"},drums:{posture:"sitting on a drum stool",position:"hands holding drumsticks",atmosphere:"energetic performance setting"},bongos:{posture:"sitting with bongos between knees",position:"hands playing the bongo drums",atmosphere:"rhythmic and vibrant setting"},"conga-drum":{posture:"standing or sitting with conga drum",position:"hands playing the conga",atmosphere:"latin or world music setting"},"steel-drums":{posture:"standing at steel drums",position:"hands holding mallets",atmosphere:"caribbean or tropical setting"},xylophone:{posture:"standing at a xylophone",position:"hands holding mallets",atmosphere:"orchestral or marching band setting"},guitar:{posture:"standing or sitting with guitar",position:"guitar held against body, hands on strings and neck",atmosphere:"rock, folk, or acoustic setting"},"electric-guitar":{posture:"standing with electric guitar",position:"guitar strapped on, hands on strings and neck",atmosphere:"rock stage or studio setting"},"acoustic-guitar":{posture:"sitting or standing with acoustic guitar",position:"guitar held naturally, hands on strings",atmosphere:"intimate acoustic or folk setting"},violin:{posture:"standing with violin under chin",position:"violin held between chin and shoulder, bow in hand",atmosphere:"classical concert or chamber setting"},viola:{posture:"standing with viola under chin",position:"viola held between chin and shoulder, bow in hand",atmosphere:"orchestral or chamber music setting"},cello:{posture:"sitting with cello between knees",position:"cello held between knees, bow in hand",atmosphere:"classical concert hall setting"},"double-bass":{posture:"standing with double bass",position:"bass held upright, hands on strings and neck",atmosphere:"jazz club or orchestral setting"},harp:{posture:"sitting with harp",position:"harp between knees, hands plucking strings",atmosphere:"ethereal and angelic setting"},banjo:{posture:"sitting or standing with banjo",position:"banjo held against body, hands on strings",atmosphere:"bluegrass or folk setting"},ukulele:{posture:"sitting or standing with ukulele",position:"ukulele held against body, hands on strings",atmosphere:"hawaiian or casual setting"},mandolin:{posture:"sitting or standing with mandolin",position:"mandolin held against body, hands on strings",atmosphere:"folk or bluegrass setting"},sitar:{posture:"sitting with sitar",position:"sitar held across lap, hands on strings",atmosphere:"indian classical or world music setting"},lute:{posture:"sitting with lute",position:"lute held against body, hands on strings",atmosphere:"renaissance or medieval setting"},koto:{posture:"sitting with koto",position:"koto on floor, hands with picks on strings",atmosphere:"japanese traditional setting"},saxophone:{posture:"standing with saxophone",position:"saxophone held to mouth, hands on keys",atmosphere:"jazz club or big band setting"},trumpet:{posture:"standing with trumpet",position:"trumpet held to mouth, hands on valves",atmosphere:"jazz, classical, or marching band setting"},trombone:{posture:"standing with trombone",position:"trombone held to mouth, hand on slide",atmosphere:"jazz, classical, or marching band setting"},flute:{posture:"standing with flute",position:"flute held horizontally to mouth, hands on keys",atmosphere:"classical orchestral or chamber setting"},clarinet:{posture:"standing with clarinet",position:"clarinet held to mouth, hands on keys",atmosphere:"classical orchestral or jazz setting"},oboe:{posture:"standing with oboe",position:"oboe held to mouth, hands on keys",atmosphere:"classical orchestral setting"},bassoon:{posture:"standing with bassoon",position:"bassoon held to mouth with strap, hands on keys",atmosphere:"classical orchestral setting"},"french-horn":{posture:"standing with french horn",position:"french horn held to mouth, hand in bell",atmosphere:"classical orchestral setting"},tuba:{posture:"standing with tuba",position:"tuba held to mouth, hands on valves",atmosphere:"marching band or orchestral setting"},harmonica:{posture:"standing or sitting with harmonica",position:"harmonica held to mouth, hands cupping it",atmosphere:"blues, folk, or country setting"},"pan-flute":{posture:"standing with pan flute",position:"pan flute held vertically to mouth",atmosphere:"world music or new age setting"},didgeridoo:{posture:"standing with didgeridoo",position:"didgeridoo held vertically to mouth",atmosphere:"australian aboriginal or world music setting"},synthesizer:{posture:"standing at synthesizer",position:"hands on keyboard and controls",atmosphere:"electronic music studio or stage setting"},keytar:{posture:"standing with keytar",position:"keytar strapped on, hands on keyboard",atmosphere:"80s synth-pop or electronic stage setting"},sampler:{posture:"standing at sampler",position:"hands on pads and controls",atmosphere:"hip-hop studio or electronic music setting"},"drum-machine":{posture:"standing at drum machine",position:"hands on pads and controls",atmosphere:"electronic music studio setting"},"dj-mixer":{posture:"standing at DJ mixer",position:"hands on turntables and mixer",atmosphere:"club or electronic music setting"},theremin:{posture:"standing with theremin",position:"hands in air controlling the theremin",atmosphere:"sci-fi or experimental music setting"},vocoder:{posture:"standing with microphone and vocoder",position:"singing into microphone",atmosphere:"electronic or robotic music setting"},microphone:{posture:"standing with microphone",position:"singing into microphone",atmosphere:"concert stage or recording studio setting"},"opera-singing":{posture:"standing in operatic pose",position:"dramatic singing pose with microphone",atmosphere:"opera house or classical concert setting"},beatboxing:{posture:"standing with microphone",position:"beatboxing into microphone",atmosphere:"hip-hop or urban music setting"},whistling:{posture:"standing or sitting",position:"whistling naturally",atmosphere:"casual or folk music setting"},tambourine:{posture:"standing or sitting with tambourine",position:"tambourine in hand, shaking or striking",atmosphere:"folk, gospel, or world music setting"},maracas:{posture:"standing or sitting with maracas",position:"maracas in both hands, shaking rhythmically",atmosphere:"latin or caribbean music setting"},castanets:{posture:"standing or sitting with castanets",position:"castanets in hands, clicking rhythmically",atmosphere:"flamenco or spanish music setting"},triangle:{posture:"standing with triangle",position:"triangle in one hand, striker in other",atmosphere:"orchestral or marching band setting"},cymbals:{posture:"standing with cymbals",position:"cymbals in both hands, ready to crash",atmosphere:"orchestral or marching band setting"},gong:{posture:"standing with gong mallet",position:"mallet raised, ready to strike gong",atmosphere:"orchestral or ceremonial setting"},cowbell:{posture:"standing with cowbell",position:"cowbell in one hand, striker in other",atmosphere:"rock, latin, or marching band setting"}}[a.name.toLowerCase()];return b?`Transform this person into a musician playing a ${a.name}. 
                Keep their face and personality exactly the same, but naturally adjust their pose to ${b.posture}.
                They should look comfortable and authentic while ${b.position}.
                The setting should feel like a ${b.atmosphere} where this performance would naturally happen.
                Keep the original photo's mood and lighting, just add the instrument in a way that feels completely natural.`:`Transform this person into a musician playing a ${a.name}. 
              Keep their face and personality exactly the same, but naturally adjust their pose to accommodate the instrument.
              They should look comfortable and authentic while playing.
              Add the ${a.name} in a natural playing position.
              Keep the original photo's mood and lighting - just make it feel like they've always been a musician.`})(a),e=`data:image/png;base64,${b}`,f=await d.fal.subscribe("fal-ai/nano-banana/edit",{input:{prompt:c,image_urls:[e],num_images:1,output_format:"png"},logs:!0,onQueueUpdate:a=>{"IN_PROGRESS"===a.status&&a.logs.map(a=>a.message).forEach(console.log)}}),g=f?.data?.images?.[0]?.url;if(!g)throw Error("Failed to generate music video thumbnail. The API did not return an image URL.");return g}catch(a){throw console.error("Error in generateMusicVideoThumbnail:",a),a&&"object"==typeof a&&"body"in a&&console.error("FAL AI Error Details:",JSON.stringify(a.body,null,2)),a}}},50084:(a,b,c)=>{"use strict";let d;c.d(b,{A:()=>g});var e=c(87550),f=c.n(e);c(33873),c(29021);try{d=new(f())("/data/instrument-fusion.db")}catch(a){console.warn("Using in-memory database due to:",a),d=new(f())(":memory:")}d.exec(`
    CREATE TABLE IF NOT EXISTS combinations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      instrument1_name TEXT NOT NULL,
      instrument1_emoji TEXT NOT NULL,
      instrument1_category TEXT NOT NULL,
      instrument2_name TEXT NOT NULL,
      instrument2_emoji TEXT NOT NULL,
      instrument2_category TEXT NOT NULL,
      generated_text TEXT NOT NULL,
      generated_image TEXT,
      generated_video TEXT,
      job_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);try{d.exec("ALTER TABLE combinations ADD COLUMN generated_video TEXT")}catch(a){}try{d.exec("ALTER TABLE combinations ADD COLUMN job_id TEXT")}catch(a){}try{d.exec(`
      CREATE TABLE IF NOT EXISTS combinations_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        instrument1_name TEXT NOT NULL,
        instrument1_emoji TEXT NOT NULL,
        instrument1_category TEXT NOT NULL,
        instrument2_name TEXT NOT NULL,
        instrument2_emoji TEXT NOT NULL,
        instrument2_category TEXT NOT NULL,
        generated_text TEXT NOT NULL,
        generated_image TEXT,
        generated_video TEXT,
        job_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `),d.exec(`
      INSERT INTO combinations_new 
      SELECT id, instrument1_name, instrument1_emoji, instrument1_category,
             instrument2_name, instrument2_emoji, instrument2_category,
             generated_text, generated_image, generated_video, job_id, created_at
      FROM combinations
    `),d.exec("DROP TABLE combinations"),d.exec("ALTER TABLE combinations_new RENAME TO combinations")}catch(a){}d.exec(`
    CREATE TABLE IF NOT EXISTS preferences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `),d.exec(`
    CREATE TABLE IF NOT EXISTS usage_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      instrument_name TEXT NOT NULL,
      usage_count INTEGER DEFAULT 1,
      last_used_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(instrument_name)
    )
  `),d.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      progress INTEGER DEFAULT 0,
      message TEXT,
      result TEXT,
      error TEXT,
      combination_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (combination_id) REFERENCES combinations (id)
    )
  `),d.exec(`
    CREATE TABLE IF NOT EXISTS songs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      combination_id INTEGER NOT NULL,
      primary_instrument_name TEXT,
      primary_instrument_category TEXT,
      lyrics TEXT NOT NULL,
      mood TEXT NOT NULL,
      genre TEXT NOT NULL,
      tempo TEXT NOT NULL,
      instruments TEXT NOT NULL,
      description TEXT NOT NULL,
      audio_url TEXT NOT NULL,
      seed INTEGER,
      tags TEXT,
      file_name TEXT,
      file_size INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (combination_id) REFERENCES combinations (id)
    )
  `);try{d.exec("ALTER TABLE songs ADD COLUMN primary_instrument_name TEXT")}catch(a){}try{d.exec("ALTER TABLE songs ADD COLUMN primary_instrument_category TEXT")}catch(a){}try{d.exec("CREATE INDEX IF NOT EXISTS idx_songs_primary_instrument ON songs (primary_instrument_name)"),d.exec("CREATE INDEX IF NOT EXISTS idx_songs_category ON songs (primary_instrument_category)"),d.exec("CREATE INDEX IF NOT EXISTS idx_songs_genre ON songs (genre)"),d.exec("CREATE INDEX IF NOT EXISTS idx_songs_mood ON songs (mood)"),d.exec("CREATE INDEX IF NOT EXISTS idx_songs_created_at ON songs (created_at)"),d.exec("CREATE INDEX IF NOT EXISTS idx_usage_stats_instrument ON usage_stats (instrument_name)"),d.exec("CREATE INDEX IF NOT EXISTS idx_combinations_created_at ON combinations (created_at)")}catch(a){}let g=d},57729:()=>{},63004:(a,b,c)=>{"use strict";c.d(b,{Gl:()=>n,hP:()=>o});var d=c(3183),e=c.n(d);process.env.B2_ENDPOINT,process.env.B2_REGION,process.env.B2_BUCKET;let f=process.env.B2_BUCKET_ID,g=process.env.B2_KEY_ID,h=process.env.B2_APP_KEY,i=process.env.B2_PUBLIC_URL,j=null;g&&h&&f&&(j=new(e())({applicationKeyId:g,applicationKey:h}));let k=!1,l=async()=>{if(!j)throw Error("B2 client not initialized. Missing environment variables.");if(!k)try{await j.authorize(),k=!0,console.log("B2 authentication successful")}catch(a){throw console.error("B2 authentication failed:",a),Error("Failed to authenticate with Backblaze B2")}},m=async(a,b,c)=>{if(!j||!f)throw Error("B2 storage not configured. Missing environment variables.");try{await l();let{uploadUrl:d,authorizationToken:e}=(await j.getUploadUrl({bucketId:f})).data,g=await j.uploadFile({uploadUrl:d,uploadAuthToken:e,fileName:`music-videos/${b}`,data:a,mime:c}),h=`${i}/${g.data.fileName}`;return console.log(`File uploaded to B2: ${h}`),h}catch(a){throw console.error("Error uploading to B2:",a),Error(`Failed to upload file to B2: ${a}`)}},n=async(a,b,c)=>{try{console.log(`Starting download from URL: ${a}`);let d=await fetch(a);if(!d.ok)throw Error(`Failed to download file from ${a}: ${d.status} ${d.statusText}`);let e=Buffer.from(await d.arrayBuffer());if(console.log(`Downloaded file size: ${e.length} bytes`),0===e.length)throw Error(`Downloaded file is empty from URL: ${a}`);return console.log(`Starting upload to B2 with filename: ${b}, contentType: ${c}`),await m(e,b,c)}catch(d){throw console.error("Error downloading and uploading to B2:",d),console.error("Error details:",{url:a,fileName:b,contentType:c,errorMessage:d instanceof Error?d.message:String(d)}),d}},o=(a,b)=>{let c=Date.now(),d=Math.random().toString(36).substring(2,8);return`${a}_${c}_${d}.${b}`}},78335:()=>{},96487:()=>{}};