use image::{ImageFormat, codecs::jpeg::JpegEncoder, imageops::FilterType};
use std::{env, fs, hint::black_box, time::Instant};

fn render(input: &[u8], width: u32, height: u32) -> image::ImageResult<Vec<u8>> {
    let img = image::load_from_memory_with_format(input, ImageFormat::Jpeg)?;
    let (mut crop_width, mut crop_height) = (img.width(), img.height());
    if crop_width * height > crop_height * width {
        crop_width = crop_height * width / height;
    } else {
        crop_height = crop_width * height / width;
    }
    let crop = img.crop_imm(
        (img.width() - crop_width) / 2,
        (img.height() - crop_height) / 2,
        crop_width,
        crop_height,
    );
    let resized = crop.resize_exact(width, height, FilterType::CatmullRom);
    let mut output = Vec::new();
    JpegEncoder::new_with_quality(&mut output, 75).encode_image(&resized)?;
    Ok(output)
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let filename = env::args().nth(1).ok_or("Укажите путь к входному JPEG")?;
    let input = fs::read(filename)?;
    for _ in 0..6 {
        black_box(render(&input, 1200, 630)?);
    }
    let count = 25;
    for _ in 0..3 {
        let start = Instant::now();
        let mut size = 0;
        for _ in 0..count {
            size = black_box(render(&input, 1200, 630)?).len();
        }
        println!(
            "{:.3} ms/op, {} bytes",
            start.elapsed().as_secs_f64() * 1000.0 / f64::from(count),
            size
        );
    }
    Ok(())
}
