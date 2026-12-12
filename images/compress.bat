@echo off
cd /d "%~dp0"
py -3.11 -c "import glob; from PIL import Image; [ (im := Image.open(f), im.thumbnail((320, 320)), im.save(f, optimize=True)) for f in glob.glob('*.png') ]; print('Готово! Все PNG сжаты до 320px.')"
pause