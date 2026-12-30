.PHONY: test demo

test:
	python3 -m unittest -v
	node --test analysis.test.mjs
	for file in *.mjs; do node --check "$$file" || exit 1; done

demo:
	python3 -m http.server 8091 --bind 127.0.0.1
