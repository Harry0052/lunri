.PHONY: demo test

demo:
	python3 -m http.server --bind 127.0.0.1 --directory demo 8800

test:
	PYTHONPATH=src python3 -m unittest discover -s tests
	node --test tests/web.test.mjs
