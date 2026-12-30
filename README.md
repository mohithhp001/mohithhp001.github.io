# mohithhp001.github.io

My portfolio, at https://mohithhp001.github.io.

The conveyor belt on the front page is a working inspection demo in plain JavaScript. Each gear is drawn, given sensor noise and compared with a clean reference image. Differences are averaged over 3x3 pixels, thresholded and grouped into connected regions, and any region of 14 pixels or more is boxed as a defect. The code is in `assets/inspect.js`.

To preview the site, run `python -m http.server` and open http://localhost:8000. To change the resume, edit the lists in `build_resume.py`, run `python build_resume.py`, then print `resume.html` to PDF from Chrome.

The Archivo typeface is used under the SIL Open Font License.

The FINQA question box runs `assets/finqa.js`, a port of the search in [FINQA_rag_ft](https://github.com/mohithhp001/FINQA_rag_ft). Its passages are packed by `tools/build_finqa_data.py`.
