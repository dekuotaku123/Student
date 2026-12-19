import studentReducer, { getRequest, getSuccess, getFailed, getError, underStudentControl, stuffDone } from "./studentSlice";

describe("studentSlice reducer", () => {
    const initialState = {
        studentsList: [],
        loading: false,
        error: null,
        response: null,
        statestatus: "idle",
    };

    it("should handle initial state", () => {
        expect(studentReducer(undefined, { type: "unknown" })).toEqual(initialState);
    });

    it("should handle getRequest", () => {
        const actual = studentReducer(initialState, getRequest());
        expect(actual.loading).toEqual(true);
    });

    it("should handle stuffDone", () => {
        const previousState = { ...initialState, loading: true, statestatus: "idle" };
        const actual = studentReducer(previousState, stuffDone());
        expect(actual.loading).toEqual(false);
        expect(actual.statestatus).toEqual("added");
    });

    it("should handle getSuccess", () => {
        const students = [{ id: 1, name: "Alice" }, { id: 2, name: "Bob" }];
        const previousState = { ...initialState, loading: true };
        const actual = studentReducer(previousState, getSuccess(students));
        expect(actual.loading).toEqual(false);
        expect(actual.studentsList).toEqual(students);
        expect(actual.error).toBeNull();
    });

    it("should handle getFailed", () => {
        const previousState = { ...initialState, loading: true };
        const actual = studentReducer(previousState, getFailed("Invalid action"));
        expect(actual.loading).toEqual(false);
        expect(actual.response).toEqual("Invalid action");
    });

    it("should handle getError", () => {
        const previousState = { ...initialState, loading: true };
        const actual = studentReducer(previousState, getError("Network Error"));
        expect(actual.loading).toEqual(false);
        expect(actual.error).toEqual("Network Error");
    });

    it("should handle underStudentControl", () => {
        const previousState = { ...initialState, loading: true, response: "Some response", statestatus: "added" };
        const actual = studentReducer(previousState, underStudentControl());
        expect(actual.loading).toEqual(false);
        expect(actual.response).toBeNull();
        expect(actual.error).toBeNull();
        expect(actual.statestatus).toEqual("idle");
    });
});