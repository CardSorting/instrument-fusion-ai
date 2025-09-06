exports.id=188,exports.ids=[188],exports.modules={11659:a=>{function b(a){return Promise.resolve().then(()=>{var b=Error("Cannot find module '"+a+"'");throw b.code="MODULE_NOT_FOUND",b})}b.keys=()=>[],b.resolve=b,b.id=11659,a.exports=b},16050:(a,b,c)=>{"use strict";c.d(b,{Y7:()=>f,sA:()=>g});var d=c(95100);let e="undefined"!=typeof process?process.env.FAL_KEY:void 0;e&&d.fal.config({credentials:e});let f=async(a,b)=>{if(!e)throw Error("FAL_KEY environment variable is not set.");try{let c=`Create an exciting music video thumbnail featuring the person from the user photo playing a ${a.name}. 
                   The scene should be dynamic and energetic, like a professional music video.
                   The person should be in an expressive, engaging pose while playing the instrument.
                   Use dramatic lighting, vibrant colors, and a concert-like atmosphere.
                   The background should be visually striking - think concert stage, studio with neon lights, or outdoor performance venue.
                   The image should capture the energy and passion of live music performance.
                   Make it look like a thumbnail for a viral music video on social media.
                   High quality, photorealistic, and visually stunning.`,e=await d.fal.subscribe("fal-ai/nano-banana/edit",{input:{prompt:c,image_urls:[b],num_images:1,output_format:"png"},logs:!0,onQueueUpdate:a=>{"IN_PROGRESS"===a.status&&a.logs.map(a=>a.message).forEach(console.log)}}),f=e?.data?.images?.[0]?.url;if(!f)throw Error("Failed to generate music video thumbnail. The API did not return an image URL.");return f}catch(a){throw console.error("Error in generateMusicVideoThumbnail:",a),a}},g=async a=>{if(!e)throw Error("FAL_KEY environment variable is not set.");try{let b=`**Video Title:** "${a.name} Performance" - An exciting music video featuring a dynamic performance with ${a.name}, showcasing the energy and passion of live music with professional production quality.`;return({piano:'**Video Title:** "Piano Dreams" - A cinematic music video featuring a passionate pianist in a grand concert hall, with dramatic lighting and emotional depth.',guitar:'**Video Title:** "Electric Soul" - An energetic performance video with dynamic camera movements, neon lights, and the raw power of live music.',drums:'**Video Title:** "Rhythm of Fire" - A high-energy drum performance with explosive visuals, stage pyrotechnics, and crowd energy.',violin:'**Video Title:** "Strings of Passion" - An elegant and emotional violin performance with beautiful lighting and artistic cinematography.',saxophone:'**Video Title:** "Jazz Nights" - A smooth jazz performance in an intimate club setting with warm, golden lighting.'})[a.name.toLowerCase()]||b}catch(a){throw console.error("Error in generateMusicVideoDescription:",a),a}}},50084:(a,b,c)=>{"use strict";c.d(b,{A:()=>i});var d=c(87550),e=c.n(d),f=c(33873);let g=c.n(f)().join(process.cwd(),"db","instrument-fusion.db"),h=new(e())(g);h.exec(`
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
  `);try{h.exec("ALTER TABLE combinations ADD COLUMN generated_video TEXT")}catch(a){}try{h.exec("ALTER TABLE combinations ADD COLUMN job_id TEXT")}catch(a){}try{h.exec(`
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
    `),h.exec(`
      INSERT INTO combinations_new 
      SELECT id, instrument1_name, instrument1_emoji, instrument1_category,
             instrument2_name, instrument2_emoji, instrument2_category,
             generated_text, generated_image, generated_video, job_id, created_at
      FROM combinations
    `),h.exec("DROP TABLE combinations"),h.exec("ALTER TABLE combinations_new RENAME TO combinations")}catch(a){}h.exec(`
    CREATE TABLE IF NOT EXISTS preferences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `),h.exec(`
    CREATE TABLE IF NOT EXISTS usage_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      instrument_name TEXT NOT NULL,
      usage_count INTEGER DEFAULT 1,
      last_used_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(instrument_name)
    )
  `);let i=h},57729:()=>{},63004:(a,b,c)=>{"use strict";c.d(b,{Gl:()=>o,hP:()=>p,vH:()=>n});var d=c(3183),e=c.n(d);process.env.B2_ENDPOINT,process.env.B2_REGION,process.env.B2_BUCKET;let f=process.env.B2_BUCKET_ID,g=process.env.B2_KEY_ID,h=process.env.B2_APP_KEY,i=process.env.B2_PUBLIC_URL,j=null;g&&h&&f&&(j=new(e())({applicationKeyId:g,applicationKey:h}));let k=!1,l=async()=>{if(!j)throw Error("B2 client not initialized. Missing environment variables.");if(!k)try{await j.authorize(),k=!0,console.log("B2 authentication successful")}catch(a){throw console.error("B2 authentication failed:",a),Error("Failed to authenticate with Backblaze B2")}},m=async(a,b,c)=>{if(!j||!f)throw Error("B2 storage not configured. Missing environment variables.");try{await l();let{uploadUrl:d,authorizationToken:e}=(await j.getUploadUrl({bucketId:f})).data,g=await j.uploadFile({uploadUrl:d,uploadAuthToken:e,fileName:`music-videos/${b}`,data:a,mime:c}),h=`${i}/${g.data.fileName}`;return console.log(`File uploaded to B2: ${h}`),h}catch(a){throw console.error("Error uploading to B2:",a),Error(`Failed to upload file to B2: ${a}`)}},n=async(a,b)=>{try{let c=a.includes(",")?a.split(",")[1]:a,d=Buffer.from(c,"base64"),e=a.startsWith("data:image/png")?"image/png":a.startsWith("data:image/jpeg")?"image/jpeg":"image/png";return await m(d,b,e)}catch(a){throw console.error("Error uploading base64 image to B2:",a),a}},o=async(a,b,c)=>{try{let d=await fetch(a);if(!d.ok)throw Error(`Failed to download file: ${d.statusText}`);let e=Buffer.from(await d.arrayBuffer());return await m(e,b,c)}catch(a){throw console.error("Error downloading and uploading to B2:",a),a}},p=(a,b)=>{let c=Date.now(),d=Math.random().toString(36).substring(2,8);return`${a}_${c}_${d}.${b}`}},67638:(a,b,c)=>{"use strict";c.d(b,{dW:()=>r,zt:()=>t});var d=c(43887),e=c(50453),f=c.n(e),g=c(95100);c(73024),c(76760);var h=c(63004),i=c(16050),j=c(50084);let k=new(f())(process.env.REDIS_URL||"redis://:MyStrongPassword123!@108.175.14.173:6379",{maxRetriesPerRequest:null}),l=new Map;new d.op("thumbnail-generation",{connection:k});let m=new d.op("video-generation",{connection:k}),n=new d.op("sound-generation",{connection:k});new d.TK("thumbnail-generation",async a=>{let{instrument:b,userPhoto:c,jobId:d}=a.data;try{q(d,"processing",10,"Starting thumbnail generation..."),q(d,"processing",30,"Generating thumbnail with FAL AI...");let a=await (0,i.Y7)(b,c);q(d,"processing",80,"Uploading thumbnail to storage...");let e=(0,h.hP)("thumbnail","png"),f=await (0,h.vH)(a,e);return q(d,"completed",100,"Thumbnail generation complete!"),{thumbnailUrl:f,thumbnailImage:a}}catch(a){throw q(d,"failed",0,`Thumbnail generation failed: ${a}`),a}},{connection:k});let o=new d.TK("video-generation",async a=>{let{combinationId:b,thumbnailUrl:c,description:d,jobId:e}=a.data;try{if(q(e,"processing",10,"Starting video generation..."),!process.env.FAL_KEY)throw Error("FAL_KEY environment variable is not set.");q(e,"processing",30,"Generating video with FAL...");let a=await g.fal.subscribe("fal-ai/pixverse/v5/image-to-video",{input:{prompt:`A short, animated music video of a musician playing an instrument. The scene is vibrant and energetic, capturing the essence of live performance. ${d}`,image_url:c,aspect_ratio:"16:9",resolution:"720p",duration:"5",camera_movement:"zoom_in"},logs:!0,onQueueUpdate:a=>{"IN_PROGRESS"===a.status&&a.logs.forEach(a=>console.log(a.message))}}),b=a?.data?.video?.url;if(!b)throw Error("Failed to generate video. The API did not return a video URL.");return q(e,"completed",100,"Video generation complete!"),{videoUrl:b}}catch(a){throw q(e,"failed",0,`Video generation failed: ${a}`),a}},{connection:k}),p=new d.TK("sound-generation",async a=>{let{combinationId:b,videoUrl:c,description:d,jobId:e}=a.data;try{if(q(e,"processing",10,"Starting sound effect generation..."),!process.env.FAL_KEY)throw Error("FAL_KEY environment variable is not set.");q(e,"processing",30,"Adding sound effects with FAL...");let a=`Musical performance sound effects for a ${d}. Include instrument sounds, ambient music, and performance atmosphere.`,b=await g.fal.subscribe("fal-ai/pixverse/v5/sound-effect",{input:{video_url:c,original_sound_switch:!1,prompt:a},logs:!0,onQueueUpdate:a=>{"IN_PROGRESS"===a.status&&a.logs.forEach(a=>console.log(a.message))}}),f=b?.data?.video?.url;if(!f)throw Error("Failed to generate sound effect. The API did not return a video URL.");q(e,"processing",80,"Uploading final video to storage...");let i=(0,h.hP)("video","mp4"),j=await (0,h.Gl)(f,i,"video/mp4");return q(e,"completed",100,"Sound effects added successfully!"),{finalVideoUrl:j}}catch(a){throw q(e,"failed",0,`Sound generation failed: ${a}`),a}},{connection:k});o.on("completed",async(a,b)=>{let{jobId:c,combinationId:d,description:e}=a.data;try{await n.add("generate-sound",{combinationId:d,videoUrl:b.videoUrl,description:e,jobId:c})}catch(a){q(c,"failed",0,`Failed to start sound generation: ${a}`)}}),p.on("completed",async(a,b)=>{let{jobId:c,combinationId:d}=a.data;try{let a={videoUrl:b.finalVideoUrl};q(c,"completed",100,"Video generation complete!",a),await s(d,a)}catch(a){q(c,"failed",0,`Failed to complete video generation: ${a}`)}});let q=(a,b,c,d,e,f)=>{l.set(a,{jobId:a,status:b,progress:c,message:d,result:e,error:f})},r=a=>l.get(a),s=async(a,b)=>{try{j.A.prepare(`
      UPDATE combinations 
      SET generated_video = ?
      WHERE id = ?
    `).run(b.videoUrl,a),console.log(`Database updated for combination ${a} with video`)}catch(b){console.error(`Failed to update database for combination ${a}:`,b)}},t=async(a,b,c)=>{let d=`video-generation-${Date.now()}-${Math.random().toString(36).substring(2,8)}`;q(d,"pending",0,"Starting video generation workflow...");try{return await m.add("generate-video",{combinationId:a,thumbnailUrl:b,description:c,jobId:d}),d}catch(a){throw q(d,"failed",0,`Video generation workflow failed: ${a}`),a}}},78335:()=>{},96487:()=>{}};