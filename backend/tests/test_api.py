import csv
import io


def _create_full_form(client):
    res = client.post(
        "/api/forms",
        json={
            "title": "Product Launch Feedback",
            "description": "Tell us what you think",
            "thank_you_message": "Thanks a bunch!",
        },
    )
    assert res.status_code == 201
    form = res.json()
    form_id = form["id"]

    questions_payloads = [
        {
            "title": "Your Name",
            "type": "short_text",
            "required": True,
            "settings": {"placeholder": "Name", "max_length": 50},
        },
        {
            "title": "Your Email",
            "type": "email",
            "required": True,
            "settings": {"placeholder": "you@example.com"},
        },
        {
            "title": "Age",
            "type": "number",
            "required": True,
            "settings": {"min_value": 18, "max_value": 120},
        },
        {
            "title": "Favorite Feature",
            "type": "multiple_choice",
            "required": True,
            "options": [
                {"label": "Builder", "value": "builder"},
                {"label": "Analytics", "value": "analytics"},
            ],
        },
        {
            "title": "Role",
            "type": "dropdown",
            "required": False,
            "options": [
                {"label": "Engineer", "value": "engineer"},
                {"label": "Designer", "value": "designer"},
            ],
        },
        {
            "title": "Recommend us?",
            "type": "yes_no",
            "required": True,
        },
        {
            "title": "Overall Rating",
            "type": "rating",
            "required": True,
            "settings": {"rating_scale": 5, "shape": "star"},
        },
        {
            "title": "Comments",
            "type": "long_text",
            "required": False,
            "settings": {"max_length": 500},
        },
    ]

    created_questions = []
    for q_payload in questions_payloads:
        q_res = client.post(f"/api/forms/{form_id}/questions", json=q_payload)
        assert q_res.status_code == 201, q_res.text
        created_questions.append(q_res.json())

    return form_id, created_questions


def test_form_creation_update_duplicate_delete(client):
    res = client.post("/api/forms", json={"title": "Customer Survey"})
    assert res.status_code == 201
    form = res.json()
    assert form["title"] == "Customer Survey"
    assert form["status"] == "draft"
    assert form["share_id"] is None

    # Update form
    patch_res = client.patch(
        f"/api/forms/{form['id']}",
        json={
            "title": "Updated Customer Survey",
            "theme": {
                "background_color": "#F9FAFB",
                "accent_color": "#2563EB",
                "font_family": "Plus Jakarta Sans",
                "button_text": "Next",
            },
            "thank_you_message": "All done!",
        },
    )
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert updated["title"] == "Updated Customer Survey"
    assert updated["theme"]["accent_color"] == "#2563EB"
    assert updated["thank_you_message"] == "All done!"

    # Add a question and duplicate
    q_res = client.post(
        f"/api/forms/{form['id']}/questions",
        json={"title": "Q1", "type": "short_text", "required": True},
    )
    assert q_res.status_code == 201

    dup_res = client.post(f"/api/forms/{form['id']}/duplicate")
    assert dup_res.status_code == 201
    dup = dup_res.json()
    assert dup["title"] == "Updated Customer Survey (Copy)"
    assert dup["status"] == "draft"
    assert len(dup["questions"]) == 1

    # Search
    list_res = client.get("/api/forms", params={"search": "Copy"})
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    # Delete original
    del_res = client.delete(f"/api/forms/{form['id']}")
    assert del_res.status_code == 204
    assert client.get(f"/api/forms/{form['id']}").status_code == 404


def test_question_creation_update_reorder_and_delete(client):
    form_id, questions = _create_full_form(client)
    assert len(questions) == 8
    assert [q["position"] for q in questions] == list(range(8))

    # Reorder: reverse the order
    reversed_ids = [q["id"] for q in reversed(questions)]
    reorder_res = client.put(
        f"/api/forms/{form_id}/questions/reorder",
        json={"question_ids": reversed_ids},
    )
    assert reorder_res.status_code == 200
    reordered = reorder_res.json()
    assert [q["id"] for q in reordered] == reversed_ids
    assert [q["position"] for q in reordered] == list(range(8))

    # Update multiple_choice options
    mc_q = next(q for q in questions if q["type"] == "multiple_choice")
    upd_res = client.patch(
        f"/api/questions/{mc_q['id']}",
        json={
            "title": "Top Feature",
            "options": [
                {"label": "Builder", "value": "builder"},
                {"label": "Analytics", "value": "analytics"},
                {"label": "Export", "value": "export"},
            ],
        },
    )
    assert upd_res.status_code == 200
    assert len(upd_res.json()["options"]) == 3

    # Delete a question and ensure positions re-index cleanly
    del_res = client.delete(f"/api/questions/{questions[0]['id']}")
    assert del_res.status_code == 204
    form_detail = client.get(f"/api/forms/{form_id}").json()
    assert len(form_detail["questions"]) == 7
    assert [q["position"] for q in form_detail["questions"]] == list(range(7))


def test_publish_unpublish_and_public_access(client):
    # Cannot publish empty form
    empty_res = client.post("/api/forms", json={"title": "Empty Form"})
    empty_id = empty_res.json()["id"]
    pub_empty = client.post(f"/api/forms/{empty_id}/publish")
    assert pub_empty.status_code == 400

    form_id, questions = _create_full_form(client)
    pub_res = client.post(f"/api/forms/{form_id}/publish")
    assert pub_res.status_code == 200
    published = pub_res.json()
    assert published["status"] == "published"
    share_id = published["share_id"]
    assert share_id is not None

    # Public GET succeeds
    public_get = client.get(f"/api/public/forms/{share_id}")
    assert public_get.status_code == 200
    assert len(public_get.json()["questions"]) == 8

    # Unpublish blocks public GET and POST
    unpub_res = client.post(f"/api/forms/{form_id}/unpublish")
    assert unpub_res.status_code == 200
    assert unpub_res.json()["status"] == "draft"

    assert client.get(f"/api/public/forms/{share_id}").status_code == 404
    post_while_draft = client.post(
        f"/api/public/forms/{share_id}/responses",
        json={"answers": []},
    )
    assert post_while_draft.status_code == 404


def test_public_validation_rules(client):
    form_id, questions = _create_full_form(client)
    share_id = client.post(f"/api/forms/{form_id}/publish").json()["share_id"]
    q_by_type = {q["type"]: q for q in questions}

    # Missing required fields + invalid email + invalid number
    bad_res = client.post(
        f"/api/public/forms/{share_id}/responses",
        json={
            "answers": [
                {"question_id": q_by_type["short_text"]["id"], "value": "   "},
                {"question_id": q_by_type["email"]["id"], "value": "not-an-email"},
                {"question_id": q_by_type["number"]["id"], "value": 10},  # below min 18
                {"question_id": q_by_type["rating"]["id"], "value": 9},  # above scale 5
            ]
        },
    )
    assert bad_res.status_code == 422
    errors = bad_res.json()["errors"]
    assert q_by_type["short_text"]["id"] in errors
    assert q_by_type["email"]["id"] in errors
    assert q_by_type["number"]["id"] in errors
    assert q_by_type["rating"]["id"] in errors
    assert q_by_type["multiple_choice"]["id"] in errors
    assert q_by_type["yes_no"]["id"] in errors

    # Non-numeric string for number question
    bad_num = client.post(
        f"/api/public/forms/{share_id}/responses",
        json={
            "answers": [
                {"question_id": q_by_type["short_text"]["id"], "value": "Alice"},
                {"question_id": q_by_type["email"]["id"], "value": "alice@example.com"},
                {"question_id": q_by_type["number"]["id"], "value": "abc"},
                {"question_id": q_by_type["multiple_choice"]["id"], "value": "builder"},
                {"question_id": q_by_type["yes_no"]["id"], "value": "yes"},
                {"question_id": q_by_type["rating"]["id"], "value": 5},
            ]
        },
    )
    assert bad_num.status_code == 422
    assert q_by_type["number"]["id"] in bad_num.json()["errors"]


def test_response_persistence_analytics_and_csv_export(client):
    form_id, questions = _create_full_form(client)
    share_id = client.post(f"/api/forms/{form_id}/publish").json()["share_id"]
    q_by_type = {q["type"]: q for q in questions}

    submissions = [
        [
            {"question_id": q_by_type["short_text"]["id"], "value": "Alice"},
            {"question_id": q_by_type["email"]["id"], "value": "alice@example.com"},
            {"question_id": q_by_type["number"]["id"], "value": 25},
            {"question_id": q_by_type["multiple_choice"]["id"], "value": "builder"},
            {"question_id": q_by_type["dropdown"]["id"], "value": "engineer"},
            {"question_id": q_by_type["yes_no"]["id"], "value": "yes"},
            {"question_id": q_by_type["rating"]["id"], "value": 5},
            {"question_id": q_by_type["long_text"]["id"], "value": "Great builder!"},
        ],
        [
            {"question_id": q_by_type["short_text"]["id"], "value": "Bob"},
            {"question_id": q_by_type["email"]["id"], "value": "bob@example.com"},
            {"question_id": q_by_type["number"]["id"], "value": 35},
            {"question_id": q_by_type["multiple_choice"]["id"], "value": "analytics"},
            {"question_id": q_by_type["dropdown"]["id"], "value": "designer"},
            {"question_id": q_by_type["yes_no"]["id"], "value": "no"},
            {"question_id": q_by_type["rating"]["id"], "value": 3},
        ],
    ]

    created_resp_ids = []
    for ans_list in submissions:
        sub_res = client.post(
            f"/api/public/forms/{share_id}/responses",
            json={"answers": ans_list},
        )
        assert sub_res.status_code == 201, sub_res.text
        body = sub_res.json()
        assert body["thank_you_message"] == "Thanks a bunch!"
        created_resp_ids.append(body["id"])

    # List responses
    list_res = client.get(f"/api/forms/{form_id}/responses")
    assert list_res.status_code == 200
    assert len(list_res.json()) == 2

    # Get single response
    single_res = client.get(f"/api/forms/{form_id}/responses/{created_resp_ids[0]}")
    assert single_res.status_code == 200
    assert len(single_res.json()["answers"]) == 8

    # Analytics
    analytics_res = client.get(f"/api/forms/{form_id}/analytics")
    assert analytics_res.status_code == 200
    analytics = analytics_res.json()
    assert analytics["total_responses"] == 2
    assert analytics["completion_rate"] == 100.0

    rating_stat = next(
        s for s in analytics["questions"] if s["question_id"] == q_by_type["rating"]["id"]
    )
    assert rating_stat["average_rating"] == 4.0

    num_stat = next(
        s for s in analytics["questions"] if s["question_id"] == q_by_type["number"]["id"]
    )
    assert num_stat["min_number"] == 25.0
    assert num_stat["max_number"] == 35.0
    assert num_stat["average_number"] == 30.0

    mc_stat = next(
        s
        for s in analytics["questions"]
        if s["question_id"] == q_by_type["multiple_choice"]["id"]
    )
    counts_map = {opt["value"]: opt["count"] for opt in mc_stat["option_counts"]}
    assert counts_map == {"builder": 1, "analytics": 1}

    # CSV Export
    csv_res = client.get(f"/api/forms/{form_id}/responses/export")
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    rows = list(csv.reader(io.StringIO(csv_res.text)))
    assert len(rows) == 3  # header + 2 responses
    assert rows[0][0] == "Response ID"
    assert "Your Name" in rows[0]
