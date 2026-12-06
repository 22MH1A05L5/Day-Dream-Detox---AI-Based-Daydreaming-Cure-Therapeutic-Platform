.PHONY: install setup run start

start: run


install:
	pip install -r requirements.txt

setup:
	python3 -m venv .venv
	source .venv/bin/activate && pip install -r requirements.txt

run:
	source .venv/bin/activate && uvicorn main:app --reload

clean:
	rm -rf .venv
