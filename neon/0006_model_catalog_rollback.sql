-- ============================================================================
-- Boox Store — model catalog seed rollback (generated, full signature)
-- Deletes ONLY seeded rows that are still byte-for-byte the untouched
-- seed: hidden/unavailable, re-imaged, renamed, described, priced,
-- conditioned or stocked rows are owner-edited and survive.
-- ============================================================================

WITH seed(slug, name, model, color, images) AS (
  VALUES
  ('model-iphone-duo', 'iPhone Duo', 'iPhone Duo', '', ARRAY['/images/iphone-extra/iphone-duo/multi/duo-colors-800x462.jpg']::text[]),
  ('model-iphone-18-pro', 'iPhone 18 Pro', 'iPhone 18 Pro', '', ARRAY['/images/iphone-extra/iphone-18-pro/burgundy/18-design-800x717.jpg', '/images/iphone-extra/iphone-18-pro/burgundy/18promax-2.jpg', '/images/iphone-extra/iphone-18-pro/burgundy/18pro-camera-800x800.jpg', '/images/iphone-extra/iphone-18-pro/multi/18-colors.jpg']::text[]),
  ('model-iphone-18-pro-max', 'iPhone 18 Pro Max', 'iPhone 18 Pro Max', '', ARRAY['/images/iphone-extra/iphone-18-pro-max/burgundy/18promax-design.jpg', '/images/iphone-extra/iphone-18-pro-max/burgundy/18pro-design-800x800.jpg', '/images/iphone-extra/iphone-18-pro-max/sky-blue/18-blue2.jpg', '/images/iphone-extra/iphone-18-pro-max/sky-blue/18-blue3.jpg']::text[]),
  ('model-iphone-17e', 'iPhone 17e', 'iPhone 17e', '', ARRAY['/images/iphone-extra/iphone-17e/white/Apple-iPhone-17e-BackDes.jpg', '/images/iphone-extra/iphone-17e/white/Apple-iPhone-17e-BackCam.jpg', '/images/iphone-extra/iphone-17e/black/Apple-iPhone-17e-BackCamera.jpg', '/images/iphone-extra/iphone-17e/multi/Apple-iPhone-17e-Colors.jpg']::text[]),
  ('model-iphone-17', 'iPhone 17', 'iPhone 17', '', ARRAY['/images/iphone-extra/iphone-17/lavender/17-camera-800x667.jpg', '/images/iphone-extra/iphone-17/sage/17-camera2.jpg', '/images/iphone-extra/iphone-17/multi/17-colors2-800x617.jpg', '/images/iphone-extra/iphone-17/multi/17-design2.jpg']::text[]),
  ('model-iphone-air', 'iPhone Air', 'iPhone Air', '', ARRAY['/images/iphone-extra/iphone-air/blue/17air-camera-800x662.jpg', '/images/iphone-extra/iphone-air/white/17air-design3.jpg', '/images/iphone-extra/iphone-air/white/17air-camera2.jpg', '/images/iphone-extra/iphone-air/multi/17air-colors-800x576.jpg', '/images/iphone-extra/iphone-air/uncertain/17air-design2-800x442.jpg']::text[]),
  ('model-iphone-17-pro', 'iPhone 17 Pro', 'iPhone 17 Pro', '', ARRAY['/images/iphone-extra/iphone-17-pro/cosmic-orange/17pro-camera2-800x677.jpg', '/images/iphone-extra/iphone-17-pro/cosmic-orange/17pro-camera2-1.jpg', '/images/iphone-extra/iphone-17-pro/grey/17pro-camera-800x687.jpg', '/images/iphone-extra/iphone-17-pro/silver/17pro-design2.jpg', '/images/iphone-extra/iphone-17-pro/multi/17pro-colors.jpg']::text[]),
  ('model-iphone-17-pro-max', 'iPhone 17 Pro Max', 'iPhone 17 Pro Max', '', ARRAY['/images/iphone-extra/iphone-17-pro-max/cosmic-orange/17promax-camera2-1.jpg']::text[]),
  ('model-iphone-16e', 'iPhone 16e', 'iPhone 16e', '', ARRAY['/images/iphone-extra/iphone-16e/white/Apple-iPhone-16e-Camera.jpg', '/images/iphone-extra/iphone-16e/white/Apple-iPhone-16e-Cam.jpg', '/images/iphone-extra/iphone-16e/white/Apple-iPhone-16e-BackCamera.jpg', '/images/iphone-extra/iphone-16e/multi/Apple-iPhone-16e-Colors.jpg']::text[]),
  ('model-iphone-16-pro-max', 'iPhone 16 Pro Max', 'iPhone 16 Pro Max', '', ARRAY['/images/iphone-extra/iphone-16-pro-max/desert-titanium/16promax-camera-1-800x800.jpg', '/images/iphone-extra/iphone-16-pro-max/desert-titanium/16promax-cameracontrol-1-800x740.jpg', '/images/iphone-extra/iphone-16-pro-max/desert-titanium/16promax-design.jpg', '/images/iphone-extra/iphone-16-pro-max/multi/16promax-colors.jpg']::text[]),
  ('model-iphone-16-pro', 'iPhone 16 Pro', 'iPhone 16 Pro', '', ARRAY['/images/iphone-extra/iphone-16-pro/desert-titanium/16pro-camera.jpg']::text[]),
  ('model-iphone-16', 'iPhone 16', 'iPhone 16', '', ARRAY['/images/iphone-extra/iphone-16/ultramarine/iphone16-design.jpg', '/images/iphone-extra/iphone-16/ultramarine/iphone16-design2.jpg', '/images/iphone-extra/iphone-16/ultramarine/iphone16-camera.jpg', '/images/iphone-extra/iphone-16/ultramarine/iphone16-cameracontroll2.jpg', '/images/iphone-extra/iphone-16/multi/16-colors.jpg']::text[]),
  ('model-iphone-15-pro-max', 'iPhone 15 Pro Max', 'iPhone 15 Pro Max', '', ARRAY['/images/iphone-extra/iphone-15-pro-max/natural-titanium/iphone15promax-camera.jpg', '/images/iphone-extra/iphone-15-pro-max/blue-titanium/iphone15promax-design2.jpg', '/images/iphone-extra/iphone-15-pro-max/blue-titanium/15promax-typec.jpg', '/images/iphone-extra/iphone-15-pro-max/blue-titanium/15promax-design.jpg', '/images/iphone-extra/iphone-15-pro-max/blue-titanium/15promax-camera-800x586.jpg', '/images/iphone-extra/iphone-15-pro-max/multi/iphone15promax-colors.jpg']::text[]),
  ('model-iphone-15-pro', 'iPhone 15 Pro', 'iPhone 15 Pro', '', ARRAY['/images/iphone-extra/iphone-15-pro/natural-titanium/iphone15pro-camera2.jpg', '/images/iphone-extra/iphone-15-pro/black-titanium/15pro-design.jpg', '/images/iphone-extra/iphone-15-pro/black-titanium/15pro-design3.jpg', '/images/iphone-extra/iphone-15-pro/white-titanium/15pro-design2.jpg', '/images/iphone-extra/iphone-15-pro/uncertain/iphone15pro-usbc3.jpg', '/images/iphone-extra/iphone-15-pro/multi/15pro-design4.jpg']::text[]),
  ('model-iphone-15-plus', 'iPhone 15 Plus', 'iPhone 15 Plus', '', ARRAY['/images/iphone-extra/iphone-15-plus/pink/iphone15plus-usbc-800x560.jpg', '/images/iphone-extra/iphone-15-plus/pink/iphone15plus-design2.jpg', '/images/iphone-extra/iphone-15-plus/blue/15plus-design.jpg']::text[]),
  ('model-iphone-16-plus', 'iPhone 16 Plus', 'iPhone 16 Plus', '', ARRAY['/images/iphone-extra/iphone-16-plus/teal/16plus-design.jpg', '/images/iphone-extra/iphone-16-plus/black/16plus-camera.jpg', '/images/iphone-extra/iphone-16-plus/white/16plus-dimn.jpg', '/images/iphone-extra/iphone-16-plus/multi/16plus-colors.jpg', '/images/iphone-extra/iphone-16-plus/uncertain/16plus-display.jpg']::text[]),
  ('model-iphone-15', 'iPhone 15', 'iPhone 15', '', ARRAY['/images/iphone-extra/iphone-15/green/iphone15-dynamicisland.jpg', '/images/iphone-extra/iphone-15/green/iphone15-design3.jpg', '/images/iphone-extra/iphone-15/pink/15-design.jpg', '/images/iphone-extra/iphone-15/multi/iphone15-colors.jpg']::text[]),
  ('model-iphone-14-pro-max', 'iPhone 14 Pro Max', 'iPhone 14 Pro Max', '', ARRAY['/images/iphone-extra/iphone-14-pro-max/deep-purple/Apple-iPhone-14-Pro-Max-Camera.jpg', '/images/iphone-extra/iphone-14-pro-max/deep-purple/Apple-iPhone-14-Pro-Max-BackCamera.jpg', '/images/iphone-extra/iphone-14-pro-max/multi/Apple-iPhone-14-Pro-Max-Colors-1.jpg']::text[]),
  ('model-iphone-14-pro', 'iPhone 14 Pro', 'iPhone 14 Pro', '', ARRAY['/images/iphone-extra/iphone-14-pro/deep-purple/Apple-iPhone-14-Pro.jpg', '/images/iphone-extra/iphone-14-pro/deep-purple/Apple-iPhone-14-Pro-Back-Camera.jpg', '/images/iphone-extra/iphone-14-pro/deep-purple/Apple-iPhone-14-Pro-Camera.jpg', '/images/iphone-extra/iphone-14-pro/gold/iphone-14-pro-design.jpg', '/images/iphone-extra/iphone-14-pro/silver/iphone-14-pro-camera-800x786.jpg']::text[]),
  ('model-iphone-14-plus', 'iPhone 14 Plus', 'iPhone 14 Plus', '', ARRAY['/images/iphone-extra/iphone-14-plus/starlight/Apple-iPhone-14-Plus-Bottom.jpg', '/images/iphone-extra/iphone-14-plus/purple/Apple-iPhone-14-Plus-Camera.jpg', '/images/iphone-extra/iphone-14-plus/midnight/Apple-iPhone-14-Plus-Cam.jpg', '/images/iphone-extra/iphone-14-plus/blue/Apple-iPhone-14-Plus-Back-Camera.jpg', '/images/iphone-extra/iphone-14-plus/multi/Apple-iPhone-14-Plus-Colors.jpg']::text[]),
  ('model-iphone-14', 'iPhone 14', 'iPhone 14', '', ARRAY['/images/iphone-extra/iphone-14/purple/Apple-iPhone-14-Camera.jpg', '/images/iphone-extra/iphone-14/uncertain/Apple-iPhone-14-Display.jpg', '/images/iphone-extra/iphone-14/multi/Apple-iPhone-14-Colors.jpg']::text[]),
  ('model-iphone-se-2022', 'iPhone SE 2022', 'iPhone SE 2022', '', ARRAY['/images/iphone-extra/iphone-se-2022/starlight/Apple-iPhone-SE-2022-Desgin.jpg', '/images/iphone-extra/iphone-se-2022/starlight/Apple-iPhone-SE-2022-Top.jpg', '/images/iphone-extra/iphone-se-2022/midnight/Apple-iPhone-SE-2022-Camera.jpg', '/images/iphone-extra/iphone-se-2022/red/Apple-iPhone-SE-2022-Cam.jpg', '/images/iphone-extra/iphone-se-2022/multi/Apple-iPhone-SE-2022-Colors.jpg']::text[]),
  ('model-iphone-13-pro-max', 'iPhone 13 Pro Max', 'iPhone 13 Pro Max', '', ARRAY['/images/iphone-extra/iphone-13-pro-max/silver/iPhone-13-Pro-Max-Camera.jpg', '/images/iphone-extra/iphone-13-pro-max/sierra-blue/iPhone-13-Pro-Max-Came.jpg', '/images/iphone-extra/iphone-13-pro-max/sierra-blue/iPhone-13-Pro-Max-Cam.jpg', '/images/iphone-extra/iphone-13-pro-max/multi/iPhone-13-Pro-Max-Desgin.jpg', '/images/iphone-extra/iphone-13-pro-max/multi/iphone-13-pro-max-colors.jpg']::text[]),
  ('model-iphone-13-pro', 'iPhone 13 Pro', 'iPhone 13 Pro', '', ARRAY['/images/iphone-extra/iphone-13-pro/sierra-blue/iPhone-13-Pro-Camera.jpg', '/images/iphone-extra/iphone-13-pro/sierra-blue/iPhone-13-Pro-Came.jpg', '/images/iphone-extra/iphone-13-pro/sierra-blue/iPhone-13-Pro-Cam.jpg', '/images/iphone-extra/iphone-13-pro/sierra-blue/iPhone-13-Pro-Battery.jpg', '/images/iphone-extra/iphone-13-pro/multi/iphone-13-pro-colors.jpg']::text[]),
  ('model-iphone-13', 'iPhone 13', 'iPhone 13', '', ARRAY['/images/iphone-extra/iphone-13/pink/IPhone-13-Desgin.jpg', '/images/iphone-extra/iphone-13/blue/IPhone-13-Camera.jpg', '/images/iphone-extra/iphone-13/starlight/IPhone-13-Cam.jpg', '/images/iphone-extra/iphone-13/midnight/IPhone-13-Battery.jpg', '/images/iphone-extra/iphone-13/multi/IPhone-13-Colors.jpg']::text[]),
  ('model-iphone-13-mini', 'iPhone 13 Mini', 'iPhone 13 Mini', '', ARRAY['/images/iphone-extra/iphone-13-mini/starlight/iPhone-13-mini-BackCam.jpg', '/images/iphone-extra/iphone-13-mini/midnight/iPhone-13-mini-Camera.jpg']::text[]),
  ('model-iphone-12-pro', 'iPhone 12 Pro', 'iPhone 12 Pro', '', ARRAY['/images/iphone-extra/iphone-12-pro/pacific-blue/Apple-iPhone-12-Pro-Camera.jpg', '/images/iphone-extra/iphone-12-pro/pacific-blue/12-pro-design.jpg', '/images/iphone-extra/iphone-12-pro/pacific-blue/iPhone-12-Pro-Camera.jpg', '/images/iphone-extra/iphone-12-pro/pacific-blue/12-pro-camera.jpg', '/images/iphone-extra/iphone-12-pro/silver/Apple-iPhone-12-Pro.jpg', '/images/iphone-extra/iphone-12-pro/gold/Apple-iPhone-12-Pro-Desgin.jpg', '/images/iphone-extra/iphone-12-pro/multi/Apple-iPhone-12-Pro-Colors.jpg', '/images/iphone-extra/iphone-12-pro/multi/Apple-iPhone-12-Pro-Color.jpg', '/images/iphone-extra/iphone-12-pro/uncertain/Apple-iPhone-12-Pro-MagSafe.jpg']::text[]),
  ('model-iphone-12', 'iPhone 12', 'iPhone 12', '', ARRAY['/images/iphone-extra/iphone-12/white/12-frame.jpg', '/images/iphone-extra/iphone-12/white/12-white.jpg', '/images/iphone-extra/iphone-12/white/12-speaker-800x483.jpg', '/images/iphone-extra/iphone-12/multi/Apple-iPhone-12-Colors.jpg']::text[]),
  ('model-iphone-12-pro-max', 'iPhone 12 Pro Max', 'iPhone 12 Pro Max', '', ARRAY['/images/iphone-extra/iphone-12-pro-max/pacific-blue/12pro-max-handson.jpg', '/images/iphone-extra/iphone-12-pro-max/pacific-blue/iPhone-12-Pro-Cam-1.jpg', '/images/iphone-extra/iphone-12-pro-max/pacific-blue/Apple-iPhone-12-Pro-Max-Cam.jpg', '/images/iphone-extra/iphone-12-pro-max/gold/12pro-max-gold.jpg', '/images/iphone-extra/iphone-12-pro-max/multi/Apple-iPhone-12-Pro-Max-Colors.jpg', '/images/iphone-extra/iphone-12-pro-max/multi/Apple-iPhone-12-Pro-Max-Camera.jpg']::text[]),
  ('model-iphone-12-mini', 'iPhone 12 Mini', 'iPhone 12 Mini', '', ARRAY['/images/iphone-extra/iphone-12-mini/blue/12-mini-design.jpg', '/images/iphone-extra/iphone-12-mini/black/Apple-iPhone-12-Mini-Cam.jpg']::text[]),
  ('model-iphone-se-2020', 'iPhone SE 2020', 'iPhone SE 2020', '', ARRAY['/images/iphone-extra/iphone-se-2020/white/Apple-iPhone-SE-2020-Desgin.jpg', '/images/iphone-extra/iphone-se-2020/red/Apple-iPhone-SE-2020-Battery.jpg', '/images/iphone-extra/iphone-se-2020/red/iPhone-SE-2020-Camera.jpg', '/images/iphone-extra/iphone-se-2020/black/Apple-iPhone-SE-2020-Cam.jpg', '/images/iphone-extra/iphone-se-2020/uncertain/Apple-iPhone-SE-2020-Display.jpg', '/images/iphone-extra/iphone-se-2020/multi/Apple-iPhone-SE-2020-Colors.jpg']::text[]),
  ('model-iphone-11-pro', 'iPhone 11 Pro', 'iPhone 11 Pro', '', ARRAY['/images/iphone-extra/iphone-11-pro/midnight-green/iPhone-11-Pro-Camera.jpg', '/images/iphone-extra/iphone-11-pro/midnight-green/iPhone-11-Pro-Back-Camera.jpg', '/images/iphone-extra/iphone-11-pro/midnight-green/Apple-iPhone-11-Pro-Back-Camera.jpg', '/images/iphone-extra/iphone-11-pro/silver/Apple-iPhone-11-Pro-Camera.jpg', '/images/iphone-extra/iphone-11-pro/silver/Apple-iPhone-11-Pro-Max-Battery.jpg', '/images/iphone-extra/iphone-11-pro/multi/Apple-iPhone-11-Pro-Colors.jpg']::text[]),
  ('model-iphone-11-pro-max', 'iPhone 11 Pro Max', 'iPhone 11 Pro Max', '', ARRAY['/images/iphone-extra/iphone-11-pro-max/midnight-green/Apple-iPhone-11-Pro-Max-Camera.jpg', '/images/iphone-extra/iphone-11-pro-max/midnight-green/Apple-iPhone-11-Pro-Max-Back-Camera.jpg', '/images/iphone-extra/iphone-11-pro-max/multi/Apple-iPhone-11-Pro-Max-Colors.jpg', '/images/iphone-extra/iphone-11-pro-max/multi/iPhone-11-Pro-Max-Colors.jpg', '/images/iphone-extra/iphone-11-pro-max/multi/iPhone-11-Pro-Max-Color.jpg']::text[]),
  ('model-iphone-11', 'iPhone 11', 'iPhone 11', '', ARRAY['/images/iphone-extra/iphone-11/green/Apple-iPhone-11-Camera.jpg', '/images/iphone-extra/iphone-11/green/Apple-iPhone-11-Battery.jpg', '/images/iphone-extra/iphone-11/multi/Apple-iPhone-11-Colors.jpg', '/images/iphone-extra/iphone-11/multi/Apple-iPhone-11-Color.jpg']::text[]),
  ('model-iphone-xs', 'iPhone XS', 'iPhone XS', '', ARRAY['/images/iphone-extra/iphone-xs/silver/Back-Apple-iPhone-XS.jpg', '/images/iphone-extra/iphone-xs/multi/xs-colors-1.jpg']::text[]),
  ('model-iphone-xs-max', 'iPhone XS Max', 'iPhone XS Max', '', ARRAY['/images/iphone-extra/iphone-xs-max/silver/Camera-Apple-iPhone-XS-Max.jpg']::text[]),
  ('model-iphone-xr', 'iPhone XR', 'iPhone XR', '', ARRAY['/images/iphone-extra/iphone-xr/yellow/Notch-iphone-xr.jpg', '/images/iphone-extra/iphone-xr/multi/Colors-Apple-iPhone-XR.jpg', '/images/iphone-extra/iphone-xr/multi/camera-Apple-iPhone-XR.jpg']::text[]),
  ('model-iphone-x', 'iPhone X', 'iPhone X', '', ARRAY['/images/iphone-extra/iphone-x/silver/iphone-x-camera.png', '/images/iphone-extra/iphone-x/silver/iphone-x-design.jpg', '/images/iphone-extra/iphone-x/multi/iphone-x-colors.jpg']::text[]),
  ('model-iphone-7-plus', 'iPhone 7 Plus', 'iPhone 7 Plus', '', '{}'::text[]),
  ('model-iphone-8-plus', 'iPhone 8 Plus', 'iPhone 8 Plus', '', ARRAY['/images/iphone-extra/iphone-8-plus/multi/iphone-8-plus-colors-800x800.jpg']::text[]),
  ('model-iphone-8', 'iPhone 8', 'iPhone 8', '', ARRAY['/images/iphone-extra/iphone-8/gold/iphone-8-camera.jpg']::text[]),
  ('model-iphone-7', 'iPhone 7', 'iPhone 7', '', '{}'::text[]),
  ('model-iphone-6', 'iPhone 6', 'iPhone 6', '', '{}'::text[]),
  ('model-iphone-6-plus', 'iPhone 6 Plus', 'iPhone 6 Plus', '', ARRAY['/images/iphone-extra/iphone-6-plus/silver/iphone-6-plus-cam.jpg']::text[]),
  ('model-iphone-6s', 'iPhone 6s', 'iPhone 6s', '', ARRAY['/images/iphone-extra/iphone-6s/rose-gold/iphone6scamera-800x595.jpg', '/images/iphone-extra/iphone-6s/rose-gold/910201511527AM_635_apple_iphone_6s.jpeg']::text[]),
  ('model-iphone-6s-plus', 'iPhone 6s Plus', 'iPhone 6s Plus', '', ARRAY['/images/iphone-extra/iphone-6s-plus/silver/iphone6s-plus-silver-select-2015-1-800x630.jpg', '/images/iphone-extra/iphone-6s-plus/multi/iphone-6s-lineup.jpg']::text[]),
  ('model-iphone-5s', 'iPhone 5s', 'iPhone 5s', '', ARRAY['/images/iphone-extra/iphone-5s/silver/iphone5s-gallery4-2013_3c70-800x600.jpg', '/images/iphone-extra/iphone-5s/multi/iphone5s-gallery2-2013_6fff-800x600.jpg']::text[])
)
DELETE FROM public.products AS p
 USING seed
 WHERE p.slug = seed.slug
   AND p.name = seed.name
   AND p.model = seed.model
   AND p.color = seed.color
   AND p.images IS NOT DISTINCT FROM seed.images
   AND p.category = 'iphone'
   AND p.name_ar IS NULL
   AND p.description IS NULL
   AND p.short_description IS NULL
   AND p.full_description IS NULL
   AND p.highlights IS NULL
   AND p.price IS NULL
   AND p.original_price IS NULL
   AND p.internal_price IS NULL
   AND p.purchase_price IS NULL
   AND p.discount_percentage IS NULL
   AND p.price_on_inquiry = true
   AND p.price_hidden = false
   AND p.brand IS NULL
   AND p.model_year IS NULL
   AND p.storage = ''
   AND p.storage_size IS NULL
   AND p.color_hex IS NULL
   AND p.condition IS NULL
   AND p.grade IS NULL
   AND p.battery_health IS NULL
   AND p.battery_cycles IS NULL
   AND p.network IS NULL
   AND p.network_type IS NULL
   AND p.sim_type IS NULL
   AND p.region IS NULL
   AND p.face_id_status IS NULL
   AND p.screen_condition IS NULL
   AND p.body_condition IS NULL
   AND p.screen_size IS NULL
   AND p.processor IS NULL
   AND p.ram IS NULL
   AND p.image_url IS NULL
   AND p.in_stock = false
   AND p.stock_quantity = 0
   AND p.is_visible = true
   AND p.is_available = true
   AND p.is_featured = false
   AND p.is_new_arrival = false
   AND p.is_best_seller = false
   AND p.show_on_homepage = false
   AND p.homepage_section IS NULL
   AND p.display_order = 0
   AND p.badge_text IS NULL
   AND p.badge_color IS NULL
   AND p.specs IS NULL
   AND p.in_the_box IS NULL
   AND p.meta_title IS NULL
   AND p.meta_description IS NULL
   AND p.internal_notes IS NULL
   AND p.warranty_days IS NULL
   AND p.is_tax_exempt IS NULL
   AND p.tax_value IS NULL;
